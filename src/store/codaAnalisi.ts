import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { creaPuzzlePartita } from '../lib/puzzle/archivio'
import { db } from '../db/db'
import { analizzaPartita } from '../lib/analisi/analizza'
import { Motore } from '../lib/motore/motore'
import { useImpostazioni } from './impostazioni'

interface StatoCoda {
  coda: string[]
  corrente: { id: string; fatte: number; totali: number } | null
  errore: string | null
  /** Partite finite da quando la coda ha cominciato a riempirsi (per "X di N"). */
  completate: number
  /** Tempo medio per partita (ms), per stimare quanto manca. */
  mediaMs: number | null
  /** Aggiunge partite alla coda (in testa se `prima`), saltando quelle già in coda. */
  aggiungi: (ids: string[], prima?: boolean) => void
  rimuovi: (id: string) => void
  svuota: () => void
}

// Motore dedicato all'analisi in background: le varianti usano un altro motore
let motore: Motore | null = null
let inEsecuzione = false

export const useCodaAnalisi = create<StatoCoda>()(
  persist(
    (set, get) => ({
  coda: [],
  corrente: null,
  errore: null,
  completate: 0,
  mediaMs: null,
  aggiungi: (ids, prima = false) => {
    const attuale = get().coda
    let coda = prima ? [...ids, ...attuale.filter((id) => !ids.includes(id))] : [...attuale, ...ids.filter((id) => !attuale.includes(id))]
    // La partita in analisi resta in testa: non la interrompo
    const cor = get().corrente?.id
    if (cor && coda.includes(cor)) coda = [cor, ...coda.filter((x) => x !== cor)]
    set({ coda, errore: null })
    void elabora()
  },
  rimuovi: (id) => set({ coda: get().coda.filter((x) => x !== id) }),
  svuota: () => set({ coda: get().corrente ? [get().corrente!.id] : [] }),
    }),
    {
      // La coda resta salvata: chiudendo l'app (o se l'iPad la sospende) riprende da dove era
      name: 'scacchiera-coda-analisi',
      partialize: (s) => ({ coda: s.coda, completate: s.completate, mediaMs: s.mediaMs }),
      onRehydrateStorage: () => (s) => {
        if (s?.coda.length) setTimeout(() => void elabora(), 1500)
      },
    },
  ),
)

// Schermo acceso durante l'analisi (iPad e iPhone sospendono le app con lo schermo spento)
let blocco: { release: () => Promise<void> } | null = null
async function tieniAcceso(attivo: boolean) {
  const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
  if (!wl) return
  try {
    if (attivo && !blocco && document.visibilityState === 'visible') blocco = await wl.request('screen')
    if (!attivo && blocco) {
      await blocco.release()
      blocco = null
    }
  } catch {
    blocco = null
  }
}
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      blocco = null // il sistema lo rilascia da solo
      return
    }
    if (useCodaAnalisi.getState().coda.length) {
      void tieniAcceso(true)
      void elabora() // se il sistema aveva fermato tutto, riparte
    }
  })

/** Analizza una partita alla volta finché la coda non è vuota. Mai due volte la stessa partita. */
class MotoreBloccato extends Error {}
let riavvii = 0

async function elabora() {
  if (inEsecuzione) return
  inEsecuzione = true
  const { getState: stato, setState: set } = useCodaAnalisi
  void tieniAcceso(true)
  try {
    while (stato().coda.length > 0) {
      const id = stato().coda[0]
      const inizio = Date.now()
      const partita = await db.partite.get(id)
      if (!partita || (await db.analisi.get(id))) {
        set({ coda: stato().coda.filter((x) => x !== id) })
        continue
      }
      if (!motore) motore = new Motore()
      const m = motore
      const profondita = useImpostazioni.getState().profondita
      set({ corrente: { id, fatte: 0, totali: partita.semimosse + 1 } })
      let analisi
      try {
        analisi = await analizzaPartita(
          id,
          partita.pgn,
          // Limite di tempo per posizione: nei finali complicati la profondità può richiedere molto.
          // Se Stockfish non risponde più (es. app sospesa dal sistema) lo riavvio e riprendo la partita.
          async (fen) =>
            (
              await Promise.race([
                m.cerca(fen, { profondita, multipv: 2, tempo: 5000 }),
                new Promise<never>((_, no) => setTimeout(() => no(new MotoreBloccato()), 30_000)),
              ])
            ).valutazione,
          profondita,
          (fatte, totali) => set({ corrente: { id, fatte, totali } }),
          () => !stato().coda.includes(id),
        )
      } catch (e) {
        if (!(e instanceof MotoreBloccato) || ++riavvii > 3) throw e
        m.chiudi()
        motore = null
        continue
      }
      riavvii = 0
      if (analisi) {
        await db.transaction('rw', db.analisi, db.partite, async () => {
          await db.analisi.put(analisi)
          const c = partita.colore ?? 'w'
          const k = analisi.conteggi[c]
          await db.partite.update(id, {
            analizzata: 1,
            sintesi: { precisione: analisi.precisione[c], imprecisioni: k.inac ?? 0, errori: k.mist ?? 0, gravi: k.blun ?? 0, perse: k.miss ?? 0 },
          })
        })
        // I miei errori diventano puzzle (se si sa con che colore giocavo)
        await creaPuzzlePartita(id).catch(() => 0)
        const ms = Date.now() - inizio
        const media = stato().mediaMs
        set({ completate: stato().completate + 1, mediaMs: media ? media * 0.8 + ms * 0.2 : ms })
      }
      set({ coda: stato().coda.filter((x) => x !== id), corrente: null })
    }
  } catch {
    motore?.chiudi()
    motore = null
    set({ errore: 'Stockfish non è riuscito ad avviarsi su questo dispositivo. Ricarica la pagina e riprova.', corrente: null })
  } finally {
    inEsecuzione = false
    set({ corrente: null })
    if (!stato().coda.length) {
      set({ completate: 0 })
      void tieniAcceso(false)
    }
  }
}
