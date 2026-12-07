import { Chess } from 'chess.js'
import type { MossaGiocata } from './classifica'

/** Mosse della partita con le posizioni prima e dopo, pronte per analisi e revisione. */
export function mosseDaPgn(pgn: string): { mosse: MossaGiocata[]; fens: string[] } {
  const c = new Chess()
  c.loadPgn(pgn)
  const storia = c.history({ verbose: true })
  const mosse: MossaGiocata[] = storia.map((m) => ({
    uci: m.from + m.to + (m.promotion ?? ''),
    san: m.san,
    colore: m.color,
    prima: m.before,
    dopo: m.after,
    da: m.from,
    a: m.to,
    pezzo: m.piece,
    cattura: m.captured,
  }))
  const fens = mosse.length ? [mosse[0].prima, ...mosse.map((m) => m.dopo)] : [c.fen()]
  return { mosse, fens }
}

/** Converte una mossa UCI in SAN nella posizione data (null se non è legale). */
export function sanDaUci(fen: string, uci: string): string | null {
  try {
    const c = new Chess(fen)
    return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
  } catch {
    return null
  }
}

/** Applica una sequenza UCI: restituisce le mosse in SAN con le posizioni (si ferma alla prima illegale). */
export function applicaLinea(fen: string, linea: string[], massimo = 99) {
  const c = new Chess(fen)
  const passi: { san: string; uci: string; fen: string; da: string; a: string }[] = []
  for (const u of linea.slice(0, massimo)) {
    try {
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
      passi.push({ san: m.san, uci: u, fen: c.fen(), da: m.from, a: m.to })
    } catch {
      break
    }
  }
  return passi
}
