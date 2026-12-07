import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import { GIORNO } from '../puzzle/sm2'
import { APERTURE } from './dati'
import { continuazioni, deviazioniRepertorio, imparata, registraVariante, rispostaAvversario, variantiDaRipassare } from './albero'

const caro = APERTURE.find((a) => a.id === 'carokann')!

describe('albero delle varianti', () => {
  it('dopo 1.e4 c6 2.d4 d5 la teoria continua con Cc3, e5 o exd5', () => {
    const c = continuazioni(caro, ['e4', 'c6', 'd4', 'd5']).map((x) => x.san).sort()
    expect(c).toEqual(['Nc3', 'e5', 'exd5'])
  })
  it('l’avversario segue la variante preferita, oppure devia', () => {
    expect(rispostaAvversario(caro, ['e4', 'c6', 'd4', 'd5'], 1, false)?.san).toBe('e5')
    const devia = rispostaAvversario(caro, ['e4', 'c6', 'd4', 'd5'], 1, true, () => 0)
    expect(devia).not.toBeNull()
    expect(caro.vars[devia!.variante].moves.split(' ')[4]).toBe(devia!.san)
    expect(rispostaAvversario(caro, caro.vars[0].moves.split(' '), 0, false)).toBeNull()
  })
})

describe('repertorio', () => {
  it('trova dove esco io dalla teoria, non quando devia l’avversario', () => {
    const d = deviazioniRepertorio([
      { id: 'a', colore: 'b', pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 *' }, // io: 4…Cf6 invece di 4…Af5
      { id: 'b', colore: 'b', pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 *' },
      { id: 'c', colore: 'b', pgn: '1. e4 c6 2. Bc4 d5 *' }, // devia il Bianco
      { id: 'd', colore: 'w', pgn: '1. e4 c6 *' }, // col Bianco non studio 1.e4 c6
      { id: 'e', colore: 'b', pgn: '1. e4 c6 2. d4 d5 3. e5 Bf5 *' }, // tutta teoria
    ])
    expect(d).toHaveLength(1)
    expect(d[0]).toMatchObject({ aperturaId: 'carokann', semimossa: 7, giocata: 'Nf6', teoria: 'Bf5', partite: ['a', 'b'] })
  })
})

describe('ripasso delle varianti', () => {
  beforeEach(() => db.ripassiAperture.clear())
  it('senza errori: imparata, torna domani; con errori ricomincia', async () => {
    const r = await registraVariante('carokann', 0, 0, 0, 0)
    expect(imparata(r)).toBe(true)
    expect(r.scadenza).toBe(GIORNO)
    expect(await variantiDaRipassare(GIORNO)).toHaveLength(1)
    const r2 = await registraVariante('carokann', 0, 3, 0, GIORNO)
    expect(imparata(r2)).toBe(false)
  })
})
