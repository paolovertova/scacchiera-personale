import { describe, expect, it } from 'vitest'
import { perLaVoce } from './voce'

describe('voce di Franci', () => {
  it('legge le mosse a parole', () => {
    expect(perLaVoce('Gioca Cxe5+ e poi O-O.')).toBe('Gioca cavallo prende e5, scacco e poi arrocco corto.')
    expect(perLaVoce('Dopo 12. e4 la mossa d8=D# vince')).toBe('Dopo pedone e4 la mossa pedone d8 e promuove a donna, matto vince')
    expect(perLaVoce('exd5 e Tad1')).toBe('pedone e prende d5 e torre a d1')
  })
  it('toglie il markdown', () => {
    expect(perLaVoce('**Attento** alla *forchetta*')).toBe('Attento alla forchetta')
  })
})
