import { db, metaLocale, statoSincronizzazione, TABELLE, type TabellaSincronizzata } from '../db/db'

/** Formato del file di backup. */
export interface Backup {
  app: 'scacchiera-personale'
  formato: 1
  creato: number
  tabelle: Partial<Record<TabellaSincronizzata, Record<string, unknown>[]>>
}

/** Tutti i dati dell'app in un oggetto (le impostazioni locali e lo stato del cloud restano fuori). */
export async function creaBackup(ora = Date.now()): Promise<Backup> {
  const tabelle: Backup['tabelle'] = {}
  for (const t of TABELLE) {
    let righe = (await db.table(t).toArray()) as Record<string, unknown>[]
    if (t === 'meta') righe = righe.filter((r) => !metaLocale(String(r.chiave)))
    tabelle[t] = righe
  }
  return { app: 'scacchiera-personale', formato: 1, creato: ora, tabelle }
}

export const nomeFileBackup = (ora = new Date()) => `scacchiera-backup-${ora.toISOString().slice(0, 10)}.json`

const PK: Record<TabellaSincronizzata, string> = { partite: 'id', analisi: 'partitaId', puzzle: 'id', ripassiAperture: 'id', meta: 'chiave' }

export class ErroreBackup extends Error {}

/**
 * Unisce un backup ai dati presenti: aggiunge ciò che manca e, per i record già presenti,
 * tiene la versione modificata più di recente. Non cancella nulla.
 */
export async function ripristinaBackup(testo: string): Promise<{ aggiunti: number; aggiornati: number }> {
  let b: Backup
  try {
    b = JSON.parse(testo)
  } catch {
    throw new ErroreBackup('Il file non è un backup valido (JSON rovinato).')
  }
  if (b?.app !== 'scacchiera-personale' || !b.tabelle) throw new ErroreBackup('Il file non è un backup di Scacchiera Personale.')
  let aggiunti = 0
  let aggiornati = 0
  for (const t of TABELLE) {
    const righe = b.tabelle[t]
    if (!Array.isArray(righe)) continue
    const tab = db.table(t)
    statoSincronizzazione.inCorso = true // conservo gli orari di modifica del backup
    try {
      await db.transaction('rw', tab, async () => {
        for (const r of righe) {
          const id = r[PK[t]]
          if (id === undefined || id === null) continue
          if (t === 'meta' && metaLocale(String(id))) continue
          const attuale = (await tab.get(id as string)) as { aggiornato?: number } | undefined
          const quando = (r.aggiornato as number | undefined) ?? 0
          if (attuale && (attuale.aggiornato ?? 0) >= quando) continue
          // senza orario prendo «adesso», così il record poi va anche nel cloud
          await tab.put({ ...r, aggiornato: quando || Date.now() })
          if (attuale) aggiornati++
          else aggiunti++
        }
      })
    } finally {
      statoSincronizzazione.inCorso = false
    }
  }
  return { aggiunti, aggiornati }
}
