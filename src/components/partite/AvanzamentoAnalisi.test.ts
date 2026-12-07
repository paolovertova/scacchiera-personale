import { describe, expect, it } from 'vitest'
import { durata } from './AvanzamentoAnalisi'

describe('durata stimata', () => {
  it('si legge bene', () => {
    expect(durata(60_000)).toBe('un paio di minuti')
    expect(durata(40 * 60_000)).toBe('circa 40 minuti')
    expect(durata(3.5 * 3_600_000)).toBe('circa 3 ore e mezza')
    expect(durata(0.9 * 3_600_000 + 60 * 60_000)).toBe('circa 2 ore')
    expect(durata(50 * 3_600_000)).toBe('circa 2 giorni')
  })
})
