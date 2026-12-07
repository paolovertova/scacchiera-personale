import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Partita } from '../../db/db'
import { partiteNuove } from './automatica'

const GIORNO = 86_400_000
const ORA = Date.UTC(2026, 11, 7)
const p = (id: string, giorniFa: number, importataGiorniFa: number, extra: Partial<Partita> = {}): Partita => ({
  id, fonte: 'chesscom', pgn: '', data: ORA - giorniFa * GIORNO, cadenza: 'blitz', valutata: true, colore: 'w', bianco: 'a', nero: 'b',
  avversario: 'b', risultato: 'vinta', esito: '1-0', semimosse: 30, importata: ORA - importataGiorniFa * GIORNO, analizzata: 0, ...extra,
})

describe('analisi automatica', () => {
  beforeEach(async () => {
    await db.partite.clear()
    await db.partite.bulkPut([
      p('nuova', 0.5, 0.1),
      p('ieri', 1, 0.1),
      p('vecchia-archivio', 300, 0.1), // scaricata ora ma giocata un anno fa: no
      p('importata-prima', 1, 5), // già presente prima dell'attivazione: no
      p('gia-analizzata', 0.5, 0.1, { analizzata: 1 }),
      p('senza-colore', 0.5, 0.1, { colore: null }),
    ])
  })

  it('accoda solo le partite nuove degli ultimi giorni, dalla più recente', async () => {
    expect(await partiteNuove(ORA - 2 * GIORNO, ORA)).toEqual(['nuova', 'ieri'])
  })
})
