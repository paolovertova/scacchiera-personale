import { describe, expect, it } from 'vitest'
import type { Puzzle } from '../../db/db'
import { difficolta, nuovoLivello, ordinaPerLivello, perLivello } from './difficolta'

const pz = (id: string, mosse: number, extra: Partial<Puzzle> = {}): Puzzle =>
  ({ id, partitaId: 'x', semimossa: 0, fen: '', soluzione: Array.from({ length: mosse * 2 - 1 }, (_, i) => `m${i}`), temi: [], fase: 'mediogioco', facilita: 2.5, intervallo: 0, ripetizioni: 0, scadenza: 0, ...extra }) as Puzzle

describe('difficoltà dei puzzle', () => {
  it('al facile basta la prima mossa, alla media due, al difficile tutta', () => {
    const p = pz('a', 3)
    expect(perLivello(p, 1).soluzione).toEqual(['m0'])
    expect(perLivello(p, 2).soluzione).toEqual(['m0', 'm1', 'm2'])
    expect(perLivello(p, 3).soluzione).toHaveLength(5)
  })
  it('più mosse = più difficile; il matto aiuta, l’errore sottile no', () => {
    expect(difficolta(pz('a', 1))).toBeLessThan(difficolta(pz('b', 2)))
    expect(difficolta(pz('a', 2, { attesa: { cp: null, mate: 2 } }))).toBeLessThan(difficolta(pz('b', 2)))
    expect(difficolta(pz('a', 1, { classe: 'mist' }))).toBeGreaterThan(difficolta(pz('b', 1, { classe: 'blun' })))
  })
  it('ordina dal più semplice al facile e dal più duro al difficile', () => {
    const el = [pz('lungo', 3), pz('corto', 1), pz('medio', 2)]
    expect(ordinaPerLivello(el, 1).map((p) => p.id)).toEqual(['corto', 'medio', 'lungo'])
    expect(ordinaPerLivello(el, 2).map((p) => p.id)).toEqual(['lungo', 'corto', 'medio'])
    expect(ordinaPerLivello(el, 3).map((p) => p.id)).toEqual(['lungo', 'medio', 'corto'])
  })
  it('facile alza, difficile abbassa, giusto resta', () => {
    expect(nuovoLivello(1, 'facile')).toBe(2)
    expect(nuovoLivello(3, 'facile')).toBe(3)
    expect(nuovoLivello(2, 'difficile')).toBe(1)
    expect(nuovoLivello(1, 'difficile')).toBe(1)
    expect(nuovoLivello(2, 'giusto')).toBe(2)
  })
})
