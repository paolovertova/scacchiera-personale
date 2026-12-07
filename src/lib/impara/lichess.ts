import { Chess } from 'chess.js'
import type { EsercizioLezione } from './lezioni'

/**
 * Esercizi in più dal database dei puzzle di Lichess (licenza CC0), scaricati dal dispositivo
 * su richiesta: GET https://lichess.org/api/puzzle/next?angle=<tema>. Nessun account richiesto.
 */
export interface RispostaPuzzleLichess {
  game: { pgn: string }
  puzzle: { id: string; rating: number; solution: string[]; themes: string[]; initialPly: number }
}

/** Converte la risposta di Lichess in un esercizio: la posizione è quella dopo la mossa dell'avversario. */
export function esercizioDaLichess(r: RispostaPuzzleLichess): (EsercizioLezione & { rating: number }) | null {
  const prova = (n: number) => {
    const c = new Chess()
    c.loadPgn(r.game.pgn)
    const storia = c.history({ verbose: true })
    const g = new Chess()
    let ultima: string | undefined
    for (const m of storia.slice(0, n)) {
      g.move(m.san)
      ultima = m.from + m.to + (m.promotion ?? '')
    }
    // la soluzione deve essere legale nella posizione trovata
    const t = new Chess(g.fen())
    for (const u of r.puzzle.solution) t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
    return { fen: g.fen(), ultima }
  }
  for (const n of [r.puzzle.initialPly + 1, Number.MAX_SAFE_INTEGER]) {
    try {
      const { fen, ultima } = prova(n)
      return { id: `lichess-${r.puzzle.id}`, fen, ultima, soluzione: r.puzzle.solution, attesa: { cp: null, mate: null }, rating: r.puzzle.rating }
    } catch {
      /* provo l'altra interpretazione */
    }
  }
  return null
}

export async function scaricaPuzzleLichess(tema: string): Promise<(EsercizioLezione & { rating: number }) | null> {
  const r = await fetch(`https://lichess.org/api/puzzle/next?angle=${encodeURIComponent(tema)}`, { headers: { Accept: 'application/json' } })
  if (!r.ok) throw new Error(`Lichess ha risposto ${r.status}`)
  return esercizioDaLichess((await r.json()) as RispostaPuzzleLichess)
}
