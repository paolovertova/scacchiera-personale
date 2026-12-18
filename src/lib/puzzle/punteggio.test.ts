import { describe, expect, it } from 'vitest'
import type { EsercizioConRating } from '../impara/pacchetti'
import { dopoPuzzle, MASSIMO, MINIMO, nuovoPunteggio, scegli, type StatoPunteggio } from './punteggio'

const es = (id: string, rating: number): EsercizioConRating => ({ id, rating, fen: '', ultima: '', soluzione: [], attesa: '' }) as unknown as EsercizioConRating
const tutti = [es('a', 400), es('b', 520), es('c', 610), es('d', 900), es('e', 1500)]

describe('puzzle a punteggio', () => {
  it('sceglie un puzzle vicino al punteggio', () => {
    expect(scegli(tutti, 600, [], () => 0)?.id).toBe('c')
    expect(scegli(tutti, 880, [], () => 0)?.id).toBe('d')
  })
  it('allarga la ricerca se vicino non c’è niente', () => {
    expect(scegli(tutti, 1300, [], () => 0)?.id).toBe('e')
  })
  it('non ripete i puzzle già fatti', () => {
    expect(scegli(tutti, 600, ['c'], () => 0)?.id).toBe('b')
  })
  it('il punteggio sale se risolvi e scende se sbagli', () => {
    expect(nuovoPunteggio(600, 600, true, 0)).toBe(616)
    expect(nuovoPunteggio(600, 600, false, 0)).toBe(584)
    // un puzzle molto più facile sbagliato fa scendere di più
    expect(600 - nuovoPunteggio(600, 400, false, 0)).toBeGreaterThan(16)
    // dopo i primi 20 si muove più piano
    expect(nuovoPunteggio(600, 600, true, 30)).toBe(610)
  })
  it('resta tra il minimo e il massimo', () => {
    expect(nuovoPunteggio(MINIMO, 1000, false, 0)).toBe(MINIMO)
    expect(nuovoPunteggio(MASSIMO, 1000, true, 0)).toBe(MASSIMO)
  })
  it('dopo un puzzle aggiorna conteggi e puzzle fatti', () => {
    const s: StatoPunteggio = { punteggio: 500, scarto: 'normale', giocati: 0, risolti: 0, fatti: [] }
    const d = dopoPuzzle(s, es('b', 520), true)
    expect(d).toMatchObject({ giocati: 1, risolti: 1, fatti: ['b'] })
    expect(d.punteggio).toBeGreaterThan(500)
  })
})
