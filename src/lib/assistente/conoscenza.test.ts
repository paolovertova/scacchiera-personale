import { describe, expect, it } from 'vitest'
import { descriviValutazione, fase, indizio, minacce, motivoMossa, occasioni, piano, spiegaMigliore } from './conoscenza'
import { Chess } from 'chess.js'

describe('conoscenza dell’allenatore', () => {
  it('vede la minaccia di matto del barbiere', () => {
    // 1.e4 e5 2.Ac4 Cc6 3.Dh5: tocca al Nero, il Bianco minaccia Dxf7#
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'
    expect(minacce(fen)[0]).toContain('minaccia matto con Dxf7#')
  })
  it('vede un pezzo in presa e un’occasione', () => {
    const fen = 'rnbqkb1r/pppppppp/8/4n3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 3'
    expect(occasioni(fen)[0]).toBe('Il cavallo dell’avversario in e5 è attaccato e non è difeso.')
    const fen2 = 'rnbqkb1r/pppppppp/8/4n3/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 3'
    expect(minacce(fen2).join(' ')).toContain('Il cavallo in e5 è attaccato')
  })
  it('descrive la valutazione dal mio punto di vista', () => {
    expect(descriviValutazione({ cp: 20, mate: null })).toBe('La posizione è in equilibrio.')
    expect(descriviValutazione({ cp: 250, mate: null }, 'w')).toBe('Tu sei in netto vantaggio: circa 2,5 pedoni.')
    expect(descriviValutazione({ cp: null, mate: -2 }, 'w')).toBe('Il tuo avversario ha un matto forzato in 2 mosse.')
  })
  it('spiega una forchetta e dà un indizio senza svelarla', () => {
    // Cc7+ forchetta re e torre
    const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1'
    expect(motivoMossa(fen, 'b5c7').join(' ')).toContain('forchetta')
    expect(indizio(fen, 'b5c7')).toBe('Prova a muovere il cavallo: cerca uno scacco.')
    expect(spiegaMigliore(fen, { cp: 500, mate: null, pv: ['b5c7', 'e8d7', 'c7a8'] }, 'w')).toMatch(/^La mossa migliore è Cc7\+\..*Cc7\+ Rd7 Cxa8/)
  })
  it('riconosce la fase e dà un piano', () => {
    expect(fase(new Chess())).toBe('apertura')
    expect(piano(new Chess().fen())[0]).toContain('apertura')
    const finale = '8/5k2/8/3P4/8/8/5K2/8 w - - 0 50'
    expect(piano(finale).join(' ')).toContain('pedone passato in d5')
  })
})

describe('motivi della mossa migliore', () => {
  it('…g6 para il matto e attacca la donna', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'
    const m = motivoMossa(fen, 'g7g6').join(' ')
    expect(m).toContain('Attacca la donna in h5')
    expect(m).toContain('Para la minaccia di matto')
    expect(motivoMossa(fen, 'a7a6').join(' ')).not.toContain('Para')
  })
})
