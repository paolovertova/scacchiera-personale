import { create } from 'zustand'
import { accedi, creaAccount, esci, leggiConfig, messaggioErrore, osservaUtente, remotoFirestore } from '../lib/cloud/firebase'
import { sincronizza } from '../lib/cloud/sincronizza'

interface Utente {
  uid: string
  email: string | null
}

interface StatoCloud {
  /** Firebase è configurato (in build o in Impostazioni). */
  configurato: boolean
  /** Si sa già se l'utente è entrato o no. */
  pronto: boolean
  utente: Utente | null
  inCorso: boolean
  ultima: number | null
  esito: string | null
  errore: string | null
  avvia: () => void
  accedi: (email: string, password: string, nuovo?: boolean) => Promise<void>
  esci: () => Promise<void>
  sincronizzaOra: () => Promise<void>
}

const OGNI = 5 * 60_000 // sincronizzazione automatica ogni 5 minuti
let avviato = false
let timer: ReturnType<typeof setInterval> | undefined
let stacca: (() => void) | undefined

export const useCloud = create<StatoCloud>()((set, get) => ({
  configurato: !!leggiConfig(),
  pronto: !leggiConfig(),
  utente: null,
  inCorso: false,
  ultima: null,
  esito: null,
  errore: null,

  /** Da chiamare all'avvio (e dopo aver cambiato la configurazione). */
  avvia: () => {
    const configurato = !!leggiConfig()
    set({ configurato, pronto: !configurato })
    stacca?.()
    clearInterval(timer)
    if (!configurato) {
      set({ utente: null })
      return
    }
    void osservaUtente((u) => {
      set({ utente: u ? { uid: u.uid, email: u.email } : null, pronto: true })
      if (u) void get().sincronizzaOra()
    }).then((f) => (stacca = f), (e) => set({ pronto: true, errore: messaggioErrore(e) }))
    timer = setInterval(() => void get().sincronizzaOra(), OGNI)
    if (!avviato) {
      avviato = true
      // tornando sull'app (es. dall'iPad in standby) prendo subito le novità
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void get().sincronizzaOra()
      })
    }
  },

  accedi: async (email, password, nuovo = false) => {
    set({ errore: null })
    try {
      await (nuovo ? creaAccount : accedi)(email.trim(), password)
    } catch (e) {
      set({ errore: messaggioErrore(e) })
      throw e
    }
  },

  esci: async () => {
    await esci()
    set({ utente: null, ultima: null, esito: null })
  },

  sincronizzaOra: async () => {
    const u = get().utente
    if (!u || get().inCorso || !navigator.onLine) return
    set({ inCorso: true, errore: null })
    try {
      const r = await sincronizza(await remotoFirestore(u.uid), u.uid)
      const parti = [r.ricevuti && `${r.ricevuti} ricevuti`, r.inviati && `${r.inviati} inviati`].filter(Boolean)
      set({ ultima: r.quando, esito: parti.length ? parti.join(' · ') : 'Tutto aggiornato' })
    } catch (e) {
      set({ errore: messaggioErrore(e) })
    } finally {
      set({ inCorso: false })
    }
  },
}))
