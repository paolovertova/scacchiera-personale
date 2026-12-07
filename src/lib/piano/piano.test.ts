import { describe, expect, it } from 'vitest'
import { vuota } from './attivita'
import { fatto, generaPiano, giorniSettimana, lunediDi } from './piano'

const ingresso = {
  lunedi: '2026-12-07',
  lezioni: [
    { id: 'presa', titolo: 'Pezzi in presa' },
    { id: 'forchetta', titolo: 'Forchetta' },
  ],
  teoria: [
    { id: 'opposizione', titolo: 'Re e pedone contro re' },
    { id: 'colonne', titolo: 'Torri sulle colonne aperte' },
  ],
  conPuzzle: true,
  conAperture: true,
}

describe('piano d’allenamento', () => {
  const p = generaPiano(ingresso)

  it('sette giorni, ognuno con 2 o 3 obiettivi e id diversi', () => {
    expect(p.giorni).toHaveLength(7)
    for (const g of p.giorni) expect(g.length).toBeGreaterThanOrEqual(2)
    const id = p.giorni.flat().map((o) => o.id)
    expect(new Set(id).size).toBe(id.length)
  })

  it('il lunedì parte dal tuo punto debole principale', () => {
    expect(p.giorni[0].map((o) => o.testo)).toEqual(['10 puzzle dai tuoi errori', '20 esercizi di «Pezzi in presa»', 'Gioca 2 partite (meglio rapid)'])
  })

  it('senza puzzle né aperture usa gli esercizi e la teoria', () => {
    const q = generaPiano({ ...ingresso, conPuzzle: false, conAperture: false })
    expect(q.giorni.flat().some((o) => o.tipo === 'puzzle' || o.tipo === 'aperture')).toBe(false)
    expect(q.giorni[1][0].tipo).toBe('teoria')
  })

  it('le caselle si riempiono con l’attività del giorno', () => {
    const a = { ...vuota(), puzzle: 12, esercizi: { presa: 7 } }
    const [puzzle, esercizi, partite] = p.giorni[0]
    expect(fatto(puzzle, a, 0)).toBe(10)
    expect(fatto(esercizi, a, 0)).toBe(7)
    expect(fatto(partite, a, 1)).toBe(1)
  })

  it('calcola il lunedì e i giorni della settimana', () => {
    expect(lunediDi(new Date(2026, 11, 10, 9))).toBe('2026-12-07')
    expect(lunediDi(new Date(2026, 11, 13, 23))).toBe('2026-12-07')
    expect(giorniSettimana('2026-12-28')[6]).toBe('2027-01-03')
  })
})
