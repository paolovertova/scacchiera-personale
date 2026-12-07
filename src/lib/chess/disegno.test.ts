import { describe, expect, it } from 'vitest'
import { alternaForma, casaDaPunto } from './disegno'

describe('casaDaPunto', () => {
  it('col Bianco in basso', () => {
    expect(casaDaPunto(5, 5, 400, 'white')).toBe('a8')
    expect(casaDaPunto(395, 395, 400, 'white')).toBe('h1')
    expect(casaDaPunto(225, 325, 400, 'white')).toBe('e2')
  })
  it('col Nero in basso', () => {
    expect(casaDaPunto(5, 5, 400, 'black')).toBe('h1')
    expect(casaDaPunto(395, 395, 400, 'black')).toBe('a8')
  })
  it('fuori dalla scacchiera', () => {
    expect(casaDaPunto(-1, 10, 400, 'white')).toBeNull()
    expect(casaDaPunto(10, 400, 400, 'white')).toBeNull()
    expect(casaDaPunto(10, 10, 0, 'white')).toBeNull()
  })
})

describe('alternaForma', () => {
  it('aggiunge una freccia e la toglie se ridisegnata', () => {
    const una = alternaForma([], 'e2', 'e4', 'green')
    expect(una).toEqual([{ orig: 'e2', dest: 'e4', brush: 'green' }])
    expect(alternaForma(una, 'e2', 'e4', 'red')).toEqual([])
  })
  it('stessa casa = cerchio, distinto dalla freccia', () => {
    const f = alternaForma([{ orig: 'e2', dest: 'e4', brush: 'green' }], 'e2', 'e2', 'blue')
    expect(f).toHaveLength(2)
    expect(f[1]).toEqual({ orig: 'e2', brush: 'blue' })
    expect(alternaForma(f, 'e2', 'e2', 'blue')).toEqual([{ orig: 'e2', dest: 'e4', brush: 'green' }])
  })
})
