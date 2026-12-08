import { describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import { aggiungiPunti, calcolaPunti, leggiPunti, livello, spiegaSoluzione } from './punti'

describe('punti dei puzzle', () => {
  it('premia il primo colpo, le mosse lunghe e la serie', () => {
    expect(calcolaPunti({ mieMosse: 1, errori: 0, aiuti: 0, soluzioneVista: false, serie: 0 }).punti).toBe(10)
    expect(calcolaPunti({ mieMosse: 2, errori: 0, aiuti: 0, soluzioneVista: false, serie: 3 }).punti).toBe(15 + 6)
    expect(calcolaPunti({ mieMosse: 1, errori: 0, aiuti: 0, soluzioneVista: false, serie: 9 }).punti).toBe(20) // bonus massimo +10
  })
  it('errori e suggerimenti tolgono punti, la soluzione vista vale zero', () => {
    expect(calcolaPunti({ mieMosse: 1, errori: 1, aiuti: 1, soluzioneVista: false, serie: 4 }).punti).toBe(4)
    expect(calcolaPunti({ mieMosse: 1, errori: 5, aiuti: 0, soluzioneVista: false, serie: 0 }).punti).toBe(2)
    expect(calcolaPunti({ mieMosse: 3, errori: 0, aiuti: 0, soluzioneVista: true, serie: 2 }).punti).toBe(0)
  })
  it('livelli dal pedone in su', () => {
    expect(livello(0).nome).toBe('Pedone')
    expect(livello(160)).toMatchObject({ nome: 'Cavallo', prossimo: 'Alfiere', mancano: 240 })
    expect(livello(99999).prossimo).toBeUndefined()
  })
  it('somma i punti di oggi e di tutti i dispositivi', async () => {
    await db.meta.put({ chiave: 'punti:2020-01-01:altro', valore: { punti: 50, puzzle: 4, primoColpo: 3 } })
    await aggiungiPunti(12, true)
    await aggiungiPunti(4, false)
    const t = await leggiPunti()
    expect(t.totale).toBe(66)
    expect(t.oggi).toBe(16)
    expect(t.puzzleOggi).toBe(2)
  })
  it('spiega la mossa della soluzione', () => {
    const r = spiegaSoluzione('6k1/3q1p1p/6p1/8/4N3/8/5PPP/6K1 w - - 0 1', ['e4f6', 'g8g7', 'f6d7'])
    expect(r[0]).toMatch(/^Cf6\+: .*forchetta/)
    expect(r[1]).toMatch(/^Cxd7: cattura la donna/)
  })
})
