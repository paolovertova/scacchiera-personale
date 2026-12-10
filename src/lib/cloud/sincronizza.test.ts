import { beforeEach, describe, expect, it } from 'vitest'
import { db, type TabellaSincronizzata } from '../../db/db'
import { segnaPuzzle, leggiAttivita, giornoDi } from '../piano/attivita'
import { sincronizza, type DocRemoto, type Remoto } from './sincronizza'

/** Firestore finto: una mappa per tabella. */
function remotoInMemoria(): Remoto & { dati: Map<string, DocRemoto> } {
  const dati = new Map<string, DocRemoto>()
  return {
    dati,
    async leggiDopo(t: TabellaSincronizzata, da: number) {
      return [...dati.entries()].filter(([k, d]) => k.startsWith(`${t}/`) && (d.scritto ?? 0) > da).map(([, d]) => d)
    },
    async scrivi(t: TabellaSincronizzata, docs: DocRemoto[]) {
      for (const d of docs) dati.set(`${t}/${d.id}`, { ...d, scritto: Date.now() })
    },
  }
}

const attendi = () => new Promise((r) => setTimeout(r, 5))

describe('sincronizzazione', () => {
  beforeEach(async () => {
    for (const t of db.tables) await t.clear()
  })

  it('invia tutto la prima volta, poi solo le modifiche', async () => {
    const r = remotoInMemoria()
    await db.ripassiAperture.put({ id: 'carokann:0', facilita: 2.5, intervallo: 1, ripetizioni: 1, scadenza: 5 })
    expect((await db.ripassiAperture.get('carokann:0'))?.aggiornato).toBeGreaterThan(0)
    const e1 = await sincronizza(r, 'u1')
    expect(e1.inviati).toBe(1)
    expect(r.dati.get('ripassiAperture/carokann:0')?.dati?.scadenza).toBe(5)
    await attendi()
    const e2 = await sincronizza(r, 'u1')
    expect(e2.inviati).toBe(0)
    // lo stato della sincronizzazione non viaggia
    expect([...r.dati.keys()].some((k) => k.includes('cloud:'))).toBe(false)
  })

  it('riceve dagli altri dispositivi senza rimandare indietro', async () => {
    const r = remotoInMemoria()
    r.dati.set('meta/impara:forchetta', { id: 'impara:forchetta', aggiornato: Date.now() - 10, scritto: Date.now(), dati: { chiave: 'impara:forchetta', valore: ['forchetta-1'] } })
    const e = await sincronizza(r, 'u1')
    expect(e.ricevuti).toBe(1)
    expect((await db.meta.get('impara:forchetta'))?.valore).toEqual(['forchetta-1'])
    await attendi()
    expect((await sincronizza(r, 'u1')).inviati).toBe(0)
  })

  it('non perde una modifica arrivata in ritardo da un altro dispositivo', async () => {
    const r = remotoInMemoria()
    await sincronizza(r, 'u1')
    // l'iPad ha modificato prima, ma ha inviato dopo la mia ultima sincronizzazione
    r.dati.set('meta/x', { id: 'x', aggiornato: Date.now() - 5000, scritto: Date.now() + 5, dati: { chiave: 'x', valore: 1 } })
    await attendi()
    await attendi()
    await sincronizza(r, 'u1')
    expect((await db.meta.get('x'))?.valore).toBe(1)
  })

  it('vince la modifica più recente e le eliminazioni si propagano', async () => {
    const r = remotoInMemoria()
    await db.ripassiAperture.put({ id: 'a:0', facilita: 2.5, intervallo: 1, ripetizioni: 1, scadenza: 1 })
    await sincronizza(r, 'u1')
    await attendi()
    // l'altro dispositivo la elimina più tardi
    r.dati.set('ripassiAperture/a:0', { id: 'a:0', aggiornato: Date.now() + 1000, eliminato: true, scritto: Date.now() })
    await sincronizza(r, 'u1')
    expect(await db.ripassiAperture.get('a:0')).toBeUndefined()
    // eliminazione locale: parte una "lapide" verso il cloud
    await db.ripassiAperture.put({ id: 'b:0', facilita: 2.5, intervallo: 1, ripetizioni: 1, scadenza: 1 })
    await sincronizza(r, 'u1')
    await attendi()
    await db.ripassiAperture.delete('b:0')
    await attendi()
    await sincronizza(r, 'u1')
    expect(r.dati.get('ripassiAperture/b:0')?.eliminato).toBe(true)
  })

  it('i progressi del piano segnati più volte nello stesso giorno restano e partono per il cloud', async () => {
    const r = remotoInMemoria()
    await segnaPuzzle()
    await sincronizza(r, 'u1')
    await attendi()
    // il secondo salvataggio era quello che perdeva la data di modifica (uno sì e uno no)
    await segnaPuzzle()
    const chiave = `attivita:${giornoDi(Date.now())}`
    expect((await db.meta.get(chiave))?.aggiornato).toBeGreaterThan(0)
    await attendi()
    await sincronizza(r, 'u1')
    // la copia vecchia del cloud (1 puzzle) non deve sovrascrivere quella del telefono (2 puzzle)
    expect((await leggiAttivita(giornoDi(Date.now()))).puzzle).toBe(2)
    expect((r.dati.get(`meta/${chiave}`)?.dati as { valore?: { puzzle: number } } | undefined)?.valore?.puzzle).toBe(2)
  })
})
