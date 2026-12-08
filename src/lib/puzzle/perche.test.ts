import { describe, expect, it } from 'vitest'
import { mosseInItaliano, percheSbagliata } from './perche'

const fen = 'r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'

describe('perché la mossa del puzzle è sbagliata', () => {
  it('spiega il pezzo lasciato in presa', () => {
    const t = percheSbagliata(fen, 'c4f7', { cp: 120, mate: null }, ['f3d4'], { cp: -150, mate: null, migliore: 'e8f7', linea: ['e8f7', 'f3e5', 'd4c2'] })
    expect(t).toMatch(/alfiere in f7/)
    expect(t).not.toMatch(/Cxd4/) // non svela la soluzione
  })
  it('se non c’è una tattica dice che l’occasione sfugge', () => {
    const t = percheSbagliata(fen, 'a2a3', { cp: 120, mate: null }, ['f3d4'], { cp: 10, mate: null, migliore: 'g8f6', linea: ['g8f6', 'd2d3'] })
    expect(t).toContain('lasci sfuggire l’occasione')
  })
})

describe('mosseInItaliano', () => {
  it('traduce le mosse inglesi dentro una frase, lasciando le parole', () => {
    expect(mosseInItaliano('Dopo Rxd4 Txd6+ exd6 perdi la donna. Re in fuga, Qh5#')).toBe('Dopo Txd4 Txd6+ exd6 perdi la donna. Re in fuga, Dh5#')
    expect(mosseInItaliano('Nf3 e Bb5')).toBe('Cf3 e Ab5')
  })
})

describe('non svela la soluzione', () => {
  it('toglie le frasi con la mossa giusta', () => {
    // forchetta: Cf6+ prende re e donna; provo Cc3
    const f = '6k1/3q1p1p/6p1/8/4N3/8/5PPP/6K1 w - - 0 1'
    const t = percheSbagliata(f, 'e4c3', { cp: 900, mate: null }, ['e4f6', 'g8g7', 'f6d7'], { cp: -50, mate: null, migliore: 'd7d2', linea: ['d7d2', 'g2g3', 'd2c1'] })
    expect(t).not.toMatch(/Cf6|Nf6|c’era/)
  })
})
