import { create } from 'zustand'
import { creaPuzzlePartita } from '../lib/puzzle/archivio'
import { db } from '../db/db'
import { analizzaPartita } from '../lib/analisi/analizza'
import { Motore } from '../lib/motore/motore'
import { useImpostazioni } from './impostazioni'

interface StatoCoda {
  coda: string[]
  corrente: { id: string; fatte: number; totali: number } | null
  errore: string | null
  /** Aggiunge partite alla coda (in testa se `prima`), saltando quelle già in coda. */
  aggiungi: (ids: string[], prima?: boolean) => void
  rimuovi: (id: string) => void
  svuota: () => void
}

// Motore dedicato all'analisi in background: le varianti usano un altro motore
let motore: Motore | null = null
let inEsecuzione = false

export const useCodaAnalisi = create<StatoCoda>()((set, get) => ({
  coda: [],
  corrente: null,
  errore: null,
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
}))

/** Analizza una partita alla volta finché la coda non è vuota. Mai due volte la stessa partita. */
async function elabora() {
  if (inEsecuzione) return
  inEsecuzione = true
  const { getState: stato, setState: set } = useCodaAnalisi
  try {
    while (stato().coda.length > 0) {
      const id = stato().coda[0]
      const partita = await db.partite.get(id)
      if (!partita || (await db.analisi.get(id))) {
        set({ coda: stato().coda.filter((x) => x !== id) })
        continue
      }
      if (!motore) motore = new Motore()
      const m = motore
      const profondita = useImpostazioni.getState().profondita
      set({ corrente: { id, fatte: 0, totali: partita.semimosse + 1 } })
      const analisi = await analizzaPartita(
        id,
        partita.pgn,
        // Limite di tempo per posizione: nei finali complicati la profondità può richiedere molto
        async (fen) => (await m.cerca(fen, { profondita, multipv: 2, tempo: 5000 })).valutazione,
        profondita,
        (fatte, totali) => set({ corrente: { id, fatte, totali } }),
        () => !stato().coda.includes(id),
      )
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
  }
}
