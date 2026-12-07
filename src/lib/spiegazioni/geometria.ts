import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'

/** Valori classici dei pezzi in punti. */
export const VALORE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }

const NOMI: Record<PieceSymbol, string> = { p: 'il pedone', n: 'il cavallo', b: 'l’alfiere', r: 'la torre', q: 'la donna', k: 're' }
const NOMI_CON_RE: Record<PieceSymbol, string> = { ...NOMI, k: 'il re' }

/** "il cavallo in e5", "la donna in d1", "il re". */
export function nomePezzo(tipo: PieceSymbol, casa?: string): string {
  if (tipo === 'k') return 'il re'
  return casa ? `${NOMI[tipo]} in ${casa}` : NOMI_CON_RE[tipo]
}

/** "la torre e il re", "il cavallo, l'alfiere e la donna". */
export function elenco(parti: string[]): string {
  if (parti.length <= 1) return parti[0] ?? ''
  return `${parti.slice(0, -1).join(', ')} e ${parti[parti.length - 1]}`
}

const COLONNE = 'abcdefgh'
const casa = (c: number, r: number) => `${COLONNE[c]}${r + 1}` as Square
const coordinate = (s: string) => [s.charCodeAt(0) - 97, Number(s[1]) - 1] as const

/** Case attaccate dal pezzo che sta in `da` (indipendentemente da chi deve muovere). */
export function caseAttaccate(chess: Chess, da: string): Square[] {
  const pezzo = chess.get(da as Square)
  if (!pezzo) return []
  const [c, r] = coordinate(da)
  const risultato: Square[] = []
  const dentro = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8
  const salti = (passi: number[][]) => {
    for (const [dx, dy] of passi) if (dentro(c + dx, r + dy)) risultato.push(casa(c + dx, r + dy))
  }
  const raggi = (direzioni: number[][]) => {
    for (const [dx, dy] of direzioni) {
      let x = c + dx
      let y = r + dy
      while (dentro(x, y)) {
        risultato.push(casa(x, y))
        if (chess.get(casa(x, y))) break
        x += dx
        y += dy
      }
    }
  }
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
  const DRITTE = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  switch (pezzo.type) {
    case 'p':
      salti(pezzo.color === 'w' ? [[1, 1], [-1, 1]] : [[1, -1], [-1, -1]])
      break
    case 'n':
      salti([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]])
      break
    case 'k':
      salti([...DIAG, ...DRITTE])
      break
    case 'b':
      raggi(DIAG)
      break
    case 'r':
      raggi(DRITTE)
      break
    case 'q':
      raggi([...DIAG, ...DRITTE])
      break
  }
  return risultato
}

/** Materiale di un colore, in punti (re escluso). */
export function materiale(chess: Chess, colore: Color): number {
  let somma = 0
  for (const riga of chess.board()) for (const p of riga) if (p && p.color === colore && p.type !== 'k') somma += VALORE[p.type]
  return somma
}

/** Differenza di materiale dal punto di vista di `colore`. */
export function bilancio(chess: Chess, colore: Color): number {
  return materiale(chess, colore) - materiale(chess, colore === 'w' ? 'b' : 'w')
}

export function avversario(c: Color): Color {
  return c === 'w' ? 'b' : 'w'
}

/** Applica una mossa UCI (restituisce la mossa verbosa o null se illegale). */
export function giocaUci(chess: Chess, uci: string) {
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  } catch {
    return null
  }
}
