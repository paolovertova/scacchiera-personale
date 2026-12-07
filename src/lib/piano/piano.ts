import type { Attivita } from './attivita'

/**
 * Piano d'allenamento settimanale: 2-3 obiettivi al giorno, scelti partendo dai tuoi punti deboli.
 * Le caselle si spuntano da sole guardando l'attività del giorno (vedi attivita.ts).
 */
export type TipoObiettivo = 'puzzle' | 'esercizi' | 'teoria' | 'aperture' | 'partite' | 'rivedi'

export interface Obiettivo {
  id: string
  tipo: TipoObiettivo
  testo: string
  quanti: number
  percorso: string
  /** Per gli esercizi: la lezione di Impara; per la teoria: la lezione di teoria. */
  lezione?: string
}

export interface Piano {
  /** Lunedì della settimana, «2026-12-07». */
  lunedi: string
  creato: number
  giorni: Obiettivo[][]
}

export interface IngressoPiano {
  lunedi: string
  /** Lezioni di Impara sui tuoi punti deboli, in ordine di priorità. */
  lezioni: { id: string; titolo: string }[]
  /** Prossime lezioni di teoria non ancora fatte (finali e mediogioco alternati). */
  teoria: { id: string; titolo: string }[]
  conPuzzle: boolean
  conAperture: boolean
}

export const NOMI_GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']

export function generaPiano(x: IngressoPiano, ora = Date.now()): Piano {
  const l1 = x.lezioni[0] ?? { id: 'presa', titolo: 'Pezzi in presa' }
  // La seconda lezione deve essere diversa dalla prima, sennò lo stesso giorno avrebbe due righe uguali
  const l2 =
    x.lezioni.find((l) => l.id !== l1.id) ??
    (l1.id === 'forchetta' ? { id: 'presa', titolo: 'Pezzi in presa' } : { id: 'forchetta', titolo: 'Forchetta' })
  const t = (i: number) => x.teoria[i] ?? x.teoria[0]
  const es = (l: { id: string; titolo: string }, n: number): Obiettivo => ({
    id: '',
    tipo: 'esercizi',
    testo: `${n} esercizi di «${l.titolo}»`,
    quanti: n,
    lezione: l.id,
    percorso: `/impara/${l.id}`,
  })
  // Senza puzzle dai propri errori si usa la lezione che quel giorno non c'è già
  const puzzle = (n: number, altra = l2): Obiettivo =>
    x.conPuzzle ? { id: '', tipo: 'puzzle', testo: `${n} puzzle dai tuoi errori`, quanti: n, percorso: '/puzzle?avvia=oggi' } : es(altra, n)
  const teoria = (i: number): Obiettivo | null => {
    const lez = t(i)
    return lez ? { id: '', tipo: 'teoria', testo: `Lezione di teoria: «${lez.titolo}»`, quanti: 1, lezione: lez.id, percorso: `/impara/teoria/${lez.id}` } : null
  }
  const aperture: Obiettivo | null = x.conAperture ? { id: '', tipo: 'aperture', testo: 'Ripassa 5 varianti delle tue aperture', quanti: 5, percorso: '/aperture' } : null
  const partite = (n: number): Obiettivo => ({ id: '', tipo: 'partite', testo: `Gioca ${n} ${n === 1 ? 'partita' : 'partite'} (meglio rapid)`, quanti: n, percorso: '/partite' })
  const rivedi = (n: number): Obiettivo => ({ id: '', tipo: 'rivedi', testo: `Rivedi ${n} partite analizzate (meglio quelle perse)`, quanti: n, percorso: '/partite' })

  const giorni: (Obiettivo | null)[][] = [
    [puzzle(10), es(l1, 20), partite(2)],
    [aperture ?? teoria(1), es(l2, 15), partite(2)],
    [puzzle(10), teoria(0), partite(2)],
    [es(l1, 20), rivedi(2)],
    [puzzle(10, l1), es(l2, 15), partite(2)],
    [teoria(1) ?? aperture, es(l1, 10), partite(3)],
    [rivedi(2), puzzle(10)],
  ]
  return {
    lunedi: x.lunedi,
    creato: ora,
    giorni: giorni.map((g, d) => g.filter((o): o is Obiettivo => !!o).map((o, i) => ({ ...o, id: `${d}-${i}` }))),
  }
}

/** Quanto hai fatto di un obiettivo in un giorno (al massimo `quanti`). */
export function fatto(o: Obiettivo, a: Attivita, partiteGiocate: number): number {
  const n =
    o.tipo === 'puzzle'
      ? a.puzzle
      : o.tipo === 'esercizi'
        ? (a.esercizi[o.lezione ?? ''] ?? 0)
        : o.tipo === 'teoria'
          ? a.teoria.length
          : o.tipo === 'aperture'
            ? a.aperture
            : o.tipo === 'partite'
              ? partiteGiocate
              : a.riviste.length
  return Math.min(o.quanti, n)
}

/** Il lunedì della settimana di una data, «2026-12-07». */
export function lunediDi(d: Date | number): string {
  const x = new Date(d)
  x.setHours(12, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Le date dei 7 giorni della settimana che comincia dal lunedì indicato. */
export function giorniSettimana(lunedi: string): string[] {
  const [a, m, g] = lunedi.split('-').map(Number)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(a, m - 1, g + i, 12)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
}
