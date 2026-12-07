import { db, metaLocale, statoSincronizzazione, TABELLE, type TabellaSincronizzata } from '../../db/db'

/** Un record come viaggia verso il cloud: i dati più l'ora dell'ultima modifica (o l'eliminazione). */
export interface DocRemoto {
  id: string
  aggiornato: number
  eliminato?: boolean
  dati?: Record<string, unknown>
  /** Ora in cui il cloud ha ricevuto il documento (la mette il server). */
  scritto?: number
}

/** Dove si salvano i dati (Firestore nell'app, una mappa in memoria nei test). */
export interface Remoto {
  /** Documenti scritti nel cloud dopo l'istante `da` (ora del server). */
  leggiDopo(tabella: TabellaSincronizzata, da: number): Promise<DocRemoto[]>
  scrivi(tabella: TabellaSincronizzata, docs: DocRemoto[]): Promise<void>
}

const CHIAVE_PK: Record<TabellaSincronizzata, string> = { partite: 'id', analisi: 'partitaId', puzzle: 'id', ripassiAperture: 'id', meta: 'chiave' }

/** Rileggo un minuto all'indietro: due scritture quasi contemporanee non vanno perse (i duplicati si scartano). */
const MARGINE = 60_000

/** Firestore non accetta `undefined`: lo tolgo con un giro JSON (i dati sono tutti serializzabili). */
const pulisci = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>

export interface EsitoSincronizzazione {
  inviati: number
  ricevuti: number
  quando: number
}

interface StatoCloud {
  inviato: number // ora locale dell'ultimo invio
  ricevuto: number // ora del server dell'ultimo documento ricevuto
}

/**
 * Sincronizza in due passi: riceve le modifiche degli altri dispositivi, poi invia le proprie.
 * In caso di conflitto vince la modifica più recente.
 */
export async function sincronizza(remoto: Remoto, utente: string, ora = Date.now()): Promise<EsitoSincronizzazione> {
  const chiave = `cloud:${utente}`
  const stato = ((await db.meta.get(chiave))?.valore as StatoCloud | undefined) ?? { inviato: -1, ricevuto: 0 }
  let inviati = 0
  let ricevuti = 0
  let ricevuto = stato.ricevuto
  const appenaRicevuti = new Set<string>() // non li rimando indietro

  // 1. Ricezione
  for (const tabella of TABELLE) {
    const docs = await remoto.leggiDopo(tabella, Math.max(0, stato.ricevuto - MARGINE))
    if (!docs.length) continue
    const t = db.table(tabella)
    statoSincronizzazione.inCorso = true
    try {
      await db.transaction('rw', t, db.eliminati, async () => {
        for (const d of docs) {
          ricevuto = Math.max(ricevuto, d.scritto ?? 0)
          if (tabella === 'meta' && metaLocale(d.id)) continue
          const locale = (await t.get(d.id)) as { aggiornato?: number } | undefined
          const lapide = await db.eliminati.get(`${tabella}:${d.id}`)
          const mia = Math.max(locale?.aggiornato ?? 0, lapide?.aggiornato ?? 0)
          if ((locale || lapide) && mia >= d.aggiornato) continue // la mia copia è più recente (o è la stessa)
          if (d.eliminato) {
            if (locale) await t.delete(d.id)
          } else if (d.dati) {
            await t.put({ ...d.dati, aggiornato: d.aggiornato })
            await db.eliminati.delete(`${tabella}:${d.id}`)
          }
          appenaRicevuti.add(`${tabella}:${d.id}`)
          ricevuti++
        }
      })
    } finally {
      statoSincronizzazione.inCorso = false
    }
  }

  // 2. Invio
  const eliminati = await db.eliminati.where('aggiornato').above(stato.inviato).toArray()
  for (const tabella of TABELLE) {
    const pk = CHIAVE_PK[tabella]
    const locali = (await db.table(tabella).toArray()) as Record<string, unknown>[]
    const docs: DocRemoto[] = locali
      .filter((r) => !(tabella === 'meta' && metaLocale(String(r.chiave))) && ((r.aggiornato as number | undefined) ?? 0) > stato.inviato)
      .map((r) => ({ id: String(r[pk]), aggiornato: (r.aggiornato as number | undefined) ?? 0, dati: pulisci(r) }))
    docs.push(...eliminati.filter((e) => e.tabella === tabella).map((e) => ({ id: e.id, aggiornato: e.aggiornato, eliminato: true })))
    const daInviare = docs.filter((d) => !appenaRicevuti.has(`${tabella}:${d.id}`))
    if (daInviare.length) await remoto.scrivi(tabella, daInviare)
    inviati += daInviare.length
  }

  await db.meta.put({ chiave, valore: { inviato: ora, ricevuto } satisfies StatoCloud })
  return { inviati, ricevuti, quando: ora }
}
