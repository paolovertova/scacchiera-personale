import { describe, expect, it } from 'vitest'
import { aggiornaLivello, daVoce, livelloIniziale, scegliPerLivello, type EsercizioConRating } from './pacchetti'

describe('pacchetti di Lichess', () => {
  it('gioca la prima mossa dell’avversario e parte da lì', () => {
    const e = daVoce(['abc', 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'g8f6 h5f7', 900])
    expect(e).toMatchObject({ id: 'lichess-abc', ultima: 'g8f6', soluzione: ['h5f7'], rating: 900 })
    expect(e!.fen.split(' ')[1]).toBe('w')
  })

  it('scarta i puzzle rotti', () => {
    expect(daVoce(['x', '8/8/8/8/8/8/8/K6k w - - 0 1', 'a1a8 h1h2', 900])).toBeNull()
  })

  const es = (rating: number, id = String(rating)): EsercizioConRating => ({ id, fen: '', soluzione: [], attesa: { cp: null, mate: null }, rating })
  const tutti = [600, 800, 1000, 1100, 1200, 1500, 1900].map((r) => es(r))

  it('sceglie quelli vicini al livello e salta i già fatti', () => {
    const scelti = scegliPerLivello(tutti, 1100, new Set(['1100']), 3, () => 0)
    expect(scelti.map((e) => e.rating)).toEqual([800, 1000, 1200])
  })

  it('il livello sale se risolvi e scende se sbagli', () => {
    expect(aggiornaLivello(1000, 1000, true)).toBe(1016)
    expect(aggiornaLivello(1000, 1000, false)).toBe(984)
    expect(aggiornaLivello(1000, 1400, true)).toBeGreaterThan(1025)
  })

  it('si parte dal rating ma al massimo da 1300', () => {
    expect(livelloIniziale(1150)).toBe(1050)
    expect(livelloIniziale(1800)).toBe(1300)
    expect(livelloIniziale(undefined)).toBe(1000)
  })
})
