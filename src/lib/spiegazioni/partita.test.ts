import { describe, expect, it } from 'vitest'
import { frasiTemiRicorrenti } from './partita'

describe('frasiTemiRicorrenti', () => {
  it('segnala solo i temi ripetuti almeno due volte', () => {
    const f = frasiTemiRicorrenti([['pezzoInPresa'], ['forchetta'], ['pezzoInPresa', 'perditaMateriale'], []])
    expect(f).toEqual(['Hai lasciato pezzi in presa 2 volte: prima di muovere controlla che ogni pezzo sia difeso.'])
  })
  it('nessun tema ripetuto: nessuna frase', () => {
    expect(frasiTemiRicorrenti([['matto'], ['forchetta']])).toEqual([])
  })
  it('tema senza frase dedicata usa il nome generico', () => {
    expect(frasiTemiRicorrenti([['infilata'], ['infilata']])[0]).toContain('infilata (2 volte)')
  })
})
