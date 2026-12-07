import { describe, expect, it } from 'vitest'
import { percheSbagliata } from './perche'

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
