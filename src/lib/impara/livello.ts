import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { aggiornaLivello, livelloIniziale } from './pacchetti'

/** Livello degli esercizi, salvato in meta (così viaggia con la sincronizzazione). */
export interface Livello {
  /** true: si adatta da solo ai risultati; false: fisso, scelto da te. */
  auto: boolean
  livello: number
}

const CHIAVE = 'livello-esercizi'

/** Il rating più recente delle tue partite valutate a cadenza rapida o blitz. */
async function ratingRecente(): Promise<number | undefined> {
  const recenti = await db.partite.orderBy('data').reverse().limit(200).toArray()
  return recenti.find((p) => p.valutata && p.eloMio && (p.cadenza === 'rapid' || p.cadenza === 'blitz'))?.eloMio ?? recenti.find((p) => p.eloMio)?.eloMio
}

export async function leggiLivello(): Promise<Livello> {
  const salvato = (await db.meta.get(CHIAVE))?.valore as Livello | undefined
  if (salvato && typeof salvato.livello === 'number') return salvato
  return { auto: true, livello: livelloIniziale(await ratingRecente()) }
}

export async function impostaLivello(l: Livello) {
  await db.meta.put({ chiave: CHIAVE, valore: { auto: l.auto, livello: Math.round(l.livello) } })
}

/** Dopo un esercizio di Lichess: in automatico il livello sale o scende. */
export async function registraRisultato(ratingPuzzle: number, risolto: boolean) {
  const l = await leggiLivello()
  if (!l.auto) return
  await impostaLivello({ auto: true, livello: aggiornaLivello(l.livello, ratingPuzzle, risolto) })
}

export function useLivello(): Livello | undefined {
  return useLiveQuery(leggiLivello, [])
}

export const LIVELLI_FISSI = [600, 800, 1000, 1100, 1200, 1300, 1400, 1600, 1800]
