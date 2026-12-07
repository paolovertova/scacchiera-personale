import { describe, expect, it } from 'vitest'
import type { Puzzle } from '../../db/db'
import type { Statistiche } from './calcola'
import { puntiFortiDeboli, testoResoconto, type Resoconto } from './resoconto'

const base: Statistiche = {
  partite: 60,
  analizzate: 20,
  risultati: { vinte: 30, patte: 5, perse: 25 },
  perColore: { w: { partite: 30, punteggio: 62 }, b: { partite: 30, punteggio: 42 } },
  precisioneMedia: 74,
  andamentoPrecisione: [],
  elo: {},
  aperture: [
    { nome: 'Italiana', colore: 'w', partite: 12, punteggio: 70 },
    { nome: 'Siciliana', colore: 'b', partite: 10, punteggio: 30 },
  ],
  perFase: {
    apertura: { precisione: 85, erroriPerPartita: 0.3, partite: 20 },
    mediogioco: { precisione: 70, erroriPerPartita: 1.8, partite: 20 },
    finale: { precisione: 75, erroriPerPartita: 0.9, partite: 10 },
  },
  tempoRimasto: [],
  velocita: [],
  conOrologio: 0,
  ricorrenti: [{ tema: 'forchetta', volte: 9, partite: 7 }],
  motiviSconfitta: [{ motivo: 'per tempo', volte: 8 }],
}

describe('punti forti e deboli', () => {
  const { forti, deboli } = puntiFortiDeboli(base, [] as Puzzle[])

  it('trova colore, apertura e fase migliori', () => {
    const t = forti.map((p) => p.testo).join(' ')
    expect(t).toContain('col Bianco')
    expect(t).toContain('Italiana')
    expect(t).toContain('in apertura')
  })

  it('trova i punti deboli con la lezione da fare', () => {
    const t = deboli.map((p) => p.testo).join(' ')
    expect(t).toContain('Siciliana')
    expect(t).toContain('nel mediogioco')
    expect(t).toContain('per tempo')
    expect(deboli.find((p) => p.testo.startsWith('Forchetta'))?.lezione?.percorso).toBe('/impara/forchetta')
  })

  it('Franci risponde «su cosa lavorare» partendo dalla priorità', () => {
    const r = { forti, deboli, analizzate: 20, errori: [], settimana: {} } as unknown as Resoconto
    expect(testoResoconto(r, 'lavoro')).toMatch(/^Lavora prima di tutto su questo/)
    expect(testoResoconto(r, 'forti')).toContain('I tuoi punti forti')
  })
})
