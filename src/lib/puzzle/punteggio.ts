import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Puzzle } from '../../db/db'
import { daVoce, type EsercizioConRating, type VocePacchetto } from '../impara/pacchetti'

/**
 * Puzzle a punteggio, come su Lichess: un pacchetto misto di puzzle di Lichess (CC0) con il loro rating,
 * e il tuo punteggio che sale quando risolvi e scende quando sbagli. Si pesca sempre vicino al tuo punteggio,
 * più o meno spostato se scegli «più facile» o «più difficile».
 */
export type Scarto = 'facile' | 'normale' | 'difficile'
export const SCARTI: Record<Scarto, { nome: string; punti: number }> = {
  facile: { nome: 'Più facile', punti: -150 },
  normale: { nome: 'Normale', punti: 0 },
  difficile: { nome: 'Più difficile', punti: 150 },
}
export const PARTENZE = [400, 500, 600, 700, 800, 1000, 1200, 1500]
export const MINIMO = 400
export const MASSIMO = 2200

export interface StatoPunteggio {
  punteggio: number
  scarto: Scarto
  giocati: number
  risolti: number
  /** Gli ultimi puzzle fatti, per non ripeterli subito. */
  fatti: string[]
}

const CHIAVE = 'puzzle-punteggio'

export async function leggiPunteggio(): Promise<StatoPunteggio | null> {
  return ((await db.meta.get(CHIAVE))?.valore as StatoPunteggio | undefined) ?? null
}
export const salvaPunteggio = (s: StatoPunteggio | null) => (s ? db.meta.put({ chiave: CHIAVE, valore: s }) : db.meta.delete(CHIAVE))
export const usePunteggio = () => useLiveQuery(async () => ({ s: await leggiPunteggio() }), [])

let cache: Promise<EsercizioConRating[]> | null = null
/** Il pacchetto misto (public/puzzle/mix.json), dal più facile al più difficile. */
export function caricaMix(): Promise<EsercizioConRating[]> {
  if (!cache)
    cache = fetch(`${import.meta.env.BASE_URL ?? '/'}puzzle/mix.json`)
      .then((r) => (r.ok ? (r.json() as Promise<VocePacchetto[]>) : []))
      .then((v) => v.map(daVoce).filter((e): e is EsercizioConRating => !!e))
      .catch(() => {
        cache = null
        return []
      })
  return cache
}

/** Un puzzle vicino al punteggio (entro 50 punti se c'è, poi sempre più largo), non tra gli ultimi fatti. */
export function scegli(tutti: EsercizioConRating[], obiettivo: number, fatti: string[], caso = Math.random): EsercizioConRating | undefined {
  const visti = new Set(fatti)
  const liberi = tutti.filter((e) => !visti.has(e.id))
  const fonte = liberi.length ? liberi : tutti
  for (const largo of [50, 100, 200, 400, 5000]) {
    const vicini = fonte.filter((e) => Math.abs(e.rating - obiettivo) <= largo)
    if (vicini.length) return vicini[Math.floor(caso() * vicini.length)]
  }
  return undefined
}

/** Come l'Elo: risolvere un puzzle più difficile di te fa salire di più, sbagliarne uno facile fa scendere di più. */
export function nuovoPunteggio(punteggio: number, ratingPuzzle: number, risolto: boolean, giocati: number): number {
  const k = giocati < 20 ? 32 : 20 // all'inizio si muove più in fretta, poi si assesta
  const atteso = 1 / (1 + 10 ** ((ratingPuzzle - punteggio) / 400))
  return Math.round(Math.min(MASSIMO, Math.max(MINIMO, punteggio + k * ((risolto ? 1 : 0) - atteso))))
}

/** Dopo un puzzle: nuovo punteggio, conteggi e ultimi fatti (al massimo 1500). */
export function dopoPuzzle(s: StatoPunteggio, e: EsercizioConRating, risolto: boolean): StatoPunteggio {
  return {
    ...s,
    punteggio: nuovoPunteggio(s.punteggio, e.rating, risolto, s.giocati),
    giocati: s.giocati + 1,
    risolti: s.risolti + (risolto ? 1 : 0),
    fatti: [...s.fatti, e.id].slice(-1500),
  }
}

/** L'esercizio nel formato del risolutore dei puzzle. */
export const comePuzzle = (e: EsercizioConRating): Puzzle => ({
  id: e.id,
  partitaId: '',
  semimossa: 0,
  fen: e.fen,
  soluzione: e.soluzione,
  temi: [],
  fase: 'mediogioco',
  facilita: 2.5,
  intervallo: 0,
  ripetizioni: 0,
  scadenza: 0,
})
