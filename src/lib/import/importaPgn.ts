import type { Partita } from '../../db/db'
import { analizzaPgn, dividiPgn, ErroreImport } from './pgn'
import { salvaNuove } from './salva'

export interface EsitoImportPgn {
  trovate: number
  nuove: number
  doppie: number
  errori: string[]
  senzaColore: number
}

/** Importa uno o più PGN (testo incollato o contenuto di file .pgn). */
export async function importaPgn(testo: string, username: string, colore?: 'w' | 'b'): Promise<EsitoImportPgn> {
  const pezzi = dividiPgn(testo)
  if (pezzi.length === 0) throw new ErroreImport('Non ho trovato nessuna partita nel testo.')
  const partite: Partita[] = []
  const errori: string[] = []
  const ora = Date.now()
  pezzi.forEach((p, i) => {
    try {
      partite.push(analizzaPgn(p, { username, colore, ora }))
    } catch (e) {
      errori.push(`Partita ${i + 1}: ${e instanceof ErroreImport ? e.message : 'non leggibile.'}`)
    }
  })
  const nuove = await salvaNuove(partite)
  return {
    trovate: pezzi.length,
    nuove,
    doppie: partite.length - nuove,
    errori,
    senzaColore: partite.filter((p) => !p.colore).length,
  }
}
