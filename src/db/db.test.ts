import { afterEach, describe, expect, it } from 'vitest'
import { DatabaseScacchiera, type Partita } from './db'

const partita = (id: string, data: number): Partita => ({
  id,
  fonte: 'chesscom',
  pgn: '1. e4 e5',
  data,
  cadenza: 'blitz',
  valutata: true,
  colore: 'w',
  bianco: 'paoloxem',
  nero: 'lupo_di_mare',
  avversario: 'lupo_di_mare',
  risultato: 'vinta',
  esito: '1-0',
  semimosse: 2,
  importata: 0,
  analizzata: 0,
})

describe('database', () => {
  const db = new DatabaseScacchiera('test-db')
  afterEach(async () => {
    await db.delete()
    await db.open()
  })

  it('non duplica una partita con lo stesso id', async () => {
    await db.partite.bulkPut([partita('a', 1), partita('a', 1), partita('b', 2)])
    expect(await db.partite.count()).toBe(2)
  })
  it('ordina per data e filtra per analisi', async () => {
    await db.partite.bulkPut([partita('a', 3), partita('b', 1), { ...partita('c', 2), analizzata: 1 }])
    const ids = (await db.partite.orderBy('data').reverse().toArray()).map((p) => p.id)
    expect(ids).toEqual(['a', 'c', 'b'])
    expect(await db.partite.where('analizzata').equals(0).count()).toBe(2)
  })
  it('trova i puzzle in scadenza', async () => {
    await db.puzzle.put({
      id: 'p1', partitaId: 'a', semimossa: 14, fen: '8/8/8/8/8/8/8/8 w - - 0 1', soluzione: ['d5c6'],
      temi: ['forchetta'], fase: 'apertura', facilita: 2.5, intervallo: 0, ripetizioni: 0, scadenza: 100,
    })
    expect(await db.puzzle.where('scadenza').belowOrEqual(Date.now()).count()).toBe(1)
    expect(await db.puzzle.where('temi').equals('forchetta').count()).toBe(1)
  })
})

describe('data di modifica', () => {
  it('resta anche quando lo stesso dato si salva più volte', async () => {
    const d = new DatabaseScacchiera(`prova-aggiornato-${Math.random()}`)
    for (let i = 0; i < 4; i++) {
      await d.meta.put({ chiave: 'attivita:2026-12-10', valore: { puzzle: i } })
      expect((await d.meta.get('attivita:2026-12-10'))?.aggiornato).toBeGreaterThan(0)
    }
    d.close()
  })
})
