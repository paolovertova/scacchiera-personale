import { db } from '../../db/db'
import { useCodaAnalisi } from '../../store/codaAnalisi'
import { useImpostazioni } from '../../store/impostazioni'

/**
 * Analisi automatica delle partite nuove. Si accodano solo le partite importate dopo che
 * l'analisi automatica è stata attivata e giocate negli ultimi 7 giorni: il vecchio archivio
 * (per esempio dopo «Scarica tutto lo storico») si analizza a blocchi, a mano.
 */
const CHIAVE = 'auto-analisi:da'
const SETTIMANA = 7 * 86_400_000

export async function partiteNuove(da: number, ora = Date.now()): Promise<string[]> {
  const nuove = await db.partite
    .where('analizzata')
    .equals(0)
    .filter((p) => !!p.colore && p.importata > da && p.data > ora - SETTIMANA)
    .toArray()
  return nuove.sort((a, b) => b.data - a.data).map((p) => p.id)
}

/** Mette in coda le partite nuove da analizzare; restituisce quante. */
export async function accodaPartiteNuove(): Promise<number> {
  if (!useImpostazioni.getState().analisiAutomatica) return 0
  let da = (await db.meta.get(CHIAVE))?.valore as number | undefined
  if (typeof da !== 'number') {
    // prima volta: da adesso in poi (meno un giorno, per le partite di oggi)
    da = Date.now() - 86_400_000
    await db.meta.put({ chiave: CHIAVE, valore: da })
  }
  const ids = await partiteNuove(da)
  if (ids.length) useCodaAnalisi.getState().aggiungi(ids, true)
  return ids.length
}
