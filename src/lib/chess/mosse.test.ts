import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { coloreDiTurno, mosseLegali, richiedePromozione } from './mosse'

describe('mosseLegali', () => {
  it('nella posizione iniziale ci sono 20 mosse da 10 case', () => {
    const d = mosseLegali(new Chess())
    expect(d.size).toBe(10)
    expect([...d.values()].flat()).toHaveLength(20)
    expect(d.get('g1')).toEqual(expect.arrayContaining(['f3', 'h3']))
  })
  it('sotto scacco restano solo le difese', () => {
    const c = new Chess('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1')
    expect(mosseLegali(c)).toEqual(new Map([['e1', ['e2']]]))
  })
})

describe('coloreDiTurno', () => {
  it('converte il colore per chessground', () => {
    expect(coloreDiTurno(new Chess())).toBe('white')
    expect(coloreDiTurno(new Chess('4k3/8/8/8/8/8/8/4K3 b - - 0 1'))).toBe('black')
  })
})

describe('richiedePromozione', () => {
  it('riconosce il pedone che arriva in fondo', () => {
    expect(richiedePromozione('8/4P3/8/8/8/8/k7/4K3 w - - 0 1', 'e7', 'e8')).toBe(true)
    expect(richiedePromozione('4K3/8/8/8/8/8/4p3/k7 b - - 0 1', 'e2', 'e1')).toBe(true)
  })
  it('non scatta per altri pezzi o traverse', () => {
    expect(richiedePromozione('8/4R3/8/8/8/8/k7/4K3 w - - 0 1', 'e7', 'e8')).toBe(false)
    expect(richiedePromozione(new Chess().fen(), 'e2', 'e4')).toBe(false)
  })
})
