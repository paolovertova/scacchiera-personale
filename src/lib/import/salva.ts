import { db, type Partita } from '../../db/db'

/**
 * Salva solo le partite che non ci sono già (stesso id). Non sovrascrive mai:
 * una partita già analizzata resta com'è. Restituisce quante sono state aggiunte.
 */
export async function salvaNuove(partite: Partita[]): Promise<number> {
  const uniche = [...new Map(partite.map((p) => [p.id, p])).values()]
  if (uniche.length === 0) return 0
  return db.transaction('rw', db.partite, async () => {
    const esistenti = await db.partite.bulkGet(uniche.map((p) => p.id))
    const nuove = uniche.filter((_, i) => !esistenti[i])
    if (nuove.length) await db.partite.bulkAdd(nuove)
    return nuove.length
  })
}
