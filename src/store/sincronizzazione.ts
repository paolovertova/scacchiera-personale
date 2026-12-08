import { create } from 'zustand'
import { db } from '../db/db'
import { chiaveSync, sincronizzaChessCom, type ProgressoSync } from '../lib/import/chesscom'
import { ErroreImport } from '../lib/import/pgn'
import { accodaPartiteNuove } from '../lib/analisi/automatica'

interface StatoSincronizzazione {
  inCorso: boolean
  progresso: ProgressoSync | null
  messaggio: string | null
  errore: string | null
  /** L'ultimo errore della sincronizzazione automatica (silenziosa). */
  erroreAutomatico: string | null
  /** Avvia la sincronizzazione; continua anche cambiando pagina. */
  avvia: (username: string, mesi?: number | null, silenziosa?: boolean) => Promise<void>
  /** Riscarica tutto lo storico (le partite già presenti non vengono duplicate). */
  scaricaTutto: (username: string) => Promise<void>
  chiudiMessaggio: () => void
}

export const useSincronizzazione = create<StatoSincronizzazione>()((set, get) => ({
  inCorso: false,
  progresso: null,
  messaggio: null,
  errore: null,
  erroreAutomatico: null,
  chiudiMessaggio: () => set({ messaggio: null, errore: null }),
  scaricaTutto: async (username) => {
    if (get().inCorso) return
    await db.meta.delete(chiaveSync(username))
    await get().avvia(username, null)
  },
  avvia: async (username, mesi = 3, silenziosa = false) => {
    if (get().inCorso) return
    set({ inCorso: true, progresso: null, errore: null, messaggio: null })
    try {
      const r = await sincronizzaChessCom({ username, mesi, onProgresso: (progresso) => set({ progresso }) })
      const testo =
        r.nuove === 0 ? 'Nessuna partita nuova: sei già aggiornato.' : r.nuove === 1 ? '1 partita nuova importata.' : `${r.nuove} partite nuove importate.`
      set({ messaggio: silenziosa && r.nuove === 0 ? null : testo, erroreAutomatico: null })
      // le partite appena arrivate (degli ultimi giorni) si analizzano da sole
      if (r.nuove) await accodaPartiteNuove().catch(() => 0)
    } catch (e) {
      const msg = e instanceof ErroreImport ? e.message : 'Qualcosa è andato storto durante la sincronizzazione.'
      // In modalità silenziosa non compare l'avviso, ma resta scritto sotto il titolo di Partite
      set(silenziosa ? { erroreAutomatico: msg } : { errore: msg })
    } finally {
      set({ inCorso: false, progresso: null })
    }
  },
}))
