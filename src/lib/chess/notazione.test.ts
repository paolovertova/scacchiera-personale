import { describe, expect, it } from 'vitest'
import { numeroMossa, sanItaliano } from './notazione'

describe('sanItaliano', () => {
  it('traduce le lettere dei pezzi', () => {
    expect(sanItaliano('Nf3')).toBe('Cf3')
    expect(sanItaliano('Bxc6+')).toBe('Axc6+')
    expect(sanItaliano('Qh5#')).toBe('Dh5#')
    expect(sanItaliano('Kg1')).toBe('Rg1')
    expect(sanItaliano('Rad1')).toBe('Tad1')
  })
  it('non tocca colonne, arrocchi e promozioni a parte il pezzo', () => {
    expect(sanItaliano('exd5')).toBe('exd5')
    expect(sanItaliano('O-O-O')).toBe('O-O-O')
    expect(sanItaliano('b8=Q+')).toBe('b8=D+')
    expect(sanItaliano('bxa1=N')).toBe('bxa1=C')
  })
})

describe('numeroMossa', () => {
  it('numera le semimosse', () => {
    expect(numeroMossa(0)).toBe('1.')
    expect(numeroMossa(1)).toBe('1…')
    expect(numeroMossa(14)).toBe('8.')
  })
})
