import { describe, expect, it } from 'vitest'
import type { Partita } from '../../db/db'
import { filtraPartite, FILTRI_VUOTI, riepilogo } from './filtri'

const p = (id: string, over: Partial<Partita>): Partita =>
  ({ id, data: 0, cadenza: 'blitz', risultato: 'vinta', colore: 'w', valutata: true, avversario: 'x', ...over }) as Partita

const lista = [
  p('a', { data: 1, avversario: 'Lupo', apertura: 'Caro-Kann Defense' }),
  p('b', { data: 3, cadenza: 'rapid', risultato: 'persa', colore: 'b', eco: 'B12' }),
  p('c', { data: 2, valutata: false, risultato: 'patta', apertura: 'Difesa Siciliana' }),
]

describe('filtraPartite', () => {
  it('ordina dalla più recente', () => {
    expect(filtraPartite(lista, FILTRI_VUOTI).map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
  it('combina i filtri', () => {
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, cadenza: 'blitz', soloValutate: true }).map((x) => x.id)).toEqual(['a'])
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, colore: 'b' }).map((x) => x.id)).toEqual(['b'])
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, risultato: 'patta' }).map((x) => x.id)).toEqual(['c'])
  })
  it('cerca senza badare a maiuscole e accenti', () => {
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, testo: 'lupo' }).map((x) => x.id)).toEqual(['a'])
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, testo: 'b12' }).map((x) => x.id)).toEqual(['b'])
    expect(filtraPartite(lista, { ...FILTRI_VUOTI, testo: 'sicilianà' }).map((x) => x.id)).toEqual(['c'])
  })
  it('riepilogo', () => {
    expect(riepilogo(lista)).toEqual({ vinte: 1, perse: 1, patte: 1 })
  })
})
