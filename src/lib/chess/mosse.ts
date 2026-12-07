import { Chess, type Square } from 'chess.js'

export type Colore = 'white' | 'black'

/** Mappa casa → case di arrivo legali, nel formato che chessground si aspetta. */
export function mosseLegali(chess: Chess): Map<Square, Square[]> {
  const dests = new Map<Square, Square[]>()
  for (const m of chess.moves({ verbose: true })) {
    const lista = dests.get(m.from)
    if (lista) lista.push(m.to)
    else dests.set(m.from, [m.to])
  }
  return dests
}

/** Il colore che deve muovere, nel formato di chessground. */
export function coloreDiTurno(chess: Chess): Colore {
  return chess.turn() === 'w' ? 'white' : 'black'
}

/** Vero se la mossa porta un pedone sull'ultima traversa (serve scegliere il pezzo). */
export function richiedePromozione(fen: string, from: string, to: string): boolean {
  const pezzo = new Chess(fen).get(from as Square)
  if (!pezzo || pezzo.type !== 'p') return false
  return (pezzo.color === 'w' && to[1] === '8') || (pezzo.color === 'b' && to[1] === '1')
}
