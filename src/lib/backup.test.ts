import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { creaBackup, ErroreBackup, ripristinaBackup } from './backup'

describe('backup', () => {
  beforeEach(async () => {
    for (const t of db.tables) await t.clear()
  })

  it('esporta e reimporta i dati', async () => {
    await db.meta.put({ chiave: 'impara:forchetta', valore: ['a'] })
    await db.meta.put({ chiave: 'cloud:u1', valore: { inviato: 1, ricevuto: 1 } })
    await db.ripassiAperture.put({ id: 'x:0', facilita: 2.5, intervallo: 1, ripetizioni: 1, scadenza: 3 })
    const b = await creaBackup()
    expect(b.tabelle.meta?.map((r) => r.chiave)).toEqual(['impara:forchetta']) // lo stato del cloud resta fuori
    for (const t of db.tables) await t.clear()
    const esito = await ripristinaBackup(JSON.stringify(b))
    expect(esito).toEqual({ aggiunti: 2, aggiornati: 0 })
    expect((await db.ripassiAperture.get('x:0'))?.scadenza).toBe(3)
  })

  it('non sovrascrive dati più recenti', async () => {
    await db.ripassiAperture.put({ id: 'x:0', facilita: 2.5, intervallo: 1, ripetizioni: 1, scadenza: 3 })
    const b = await creaBackup()
    b.tabelle.ripassiAperture![0].aggiornato = 1
    b.tabelle.ripassiAperture![0].scadenza = 99
    expect(await ripristinaBackup(JSON.stringify(b))).toEqual({ aggiunti: 0, aggiornati: 0 })
    expect((await db.ripassiAperture.get('x:0'))?.scadenza).toBe(3)
  })

  it('rifiuta file che non sono backup', async () => {
    await expect(ripristinaBackup('ciao')).rejects.toBeInstanceOf(ErroreBackup)
    await expect(ripristinaBackup('{"a":1}')).rejects.toBeInstanceOf(ErroreBackup)
  })
})
