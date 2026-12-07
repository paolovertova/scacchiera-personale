import { describe, expect, it } from 'vitest'
import { descriviCadenza, formattaOrologio, fraseFinale, orologiAl, tempoFa } from './formato'

describe('formato', () => {
  it('orologio', () => {
    expect(formattaOrologio(598.5)).toBe('9:58')
    expect(formattaOrologio(7.34)).toBe('0:07.3')
    expect(formattaOrologio(3720)).toBe('1:02:00')
    expect(formattaOrologio(-3)).toBe('0:00.0')
  })
  it('tempo fa', () => {
    expect(tempoFa(0, 30_000)).toBe('adesso')
    expect(tempoFa(0, 5 * 60_000)).toBe('5 min fa')
    expect(tempoFa(0, 26 * 3600_000)).toBe('ieri')
  })
  it('cadenza', () => {
    expect(descriviCadenza({ cadenza: 'blitz', tempoBase: 180, incremento: 2 })).toBe('Blitz 3+2')
    expect(descriviCadenza({ cadenza: 'bullet', tempoBase: 30, incremento: 0 })).toBe('Bullet 30s+0')
    expect(descriviCadenza({ cadenza: 'rapid', tempoBase: 600 })).toBe('Rapid 10+0')
    expect(descriviCadenza({ cadenza: 'daily' })).toBe('Giornaliera')
  })
  it('orologi alla semimossa', () => {
    const o = [598, 597, 590, 581]
    expect(orologiAl(o, 0, 600)).toEqual({ w: 600, b: 600 })
    expect(orologiAl(o, 1, 600)).toEqual({ w: 598, b: 600 })
    expect(orologiAl(o, 4, 600)).toEqual({ w: 590, b: 581 })
    expect(orologiAl(undefined, 2)).toEqual({})
  })
})

describe('fraseFinale', () => {
  it('descrive come è finita', () => {
    expect(fraseFinale({ risultato: 'persa', esito: '0-1', motivo: 'per abbandono' })).toBe('Hai perso per abbandono')
    expect(fraseFinale({ risultato: 'vinta', esito: '0-1', motivo: 'scacco matto' })).toBe('Hai vinto per scacco matto')
    expect(fraseFinale({ risultato: 'patta', esito: '1/2-1/2', motivo: "patta d'accordo" })).toBe("Patta d'accordo")
    expect(fraseFinale({ risultato: 'sconosciuto', esito: '1-0', motivo: 'per tempo' })).toBe('Vince il Bianco per tempo')
    expect(fraseFinale({ risultato: 'sconosciuto', esito: '*' })).toBe('Partita non conclusa')
  })
})
