import { Chess } from 'chess.js'
import type { EsercizioLezione } from './lezioni'

/**
 * Pacchetti di esercizi per tema presi dal database dei puzzle di Lichess (licenza CC0).
 * Li prepara scripts/puzzle-lichess.mjs durante la pubblicazione: public/puzzle/<tema>.json.
 * Ogni voce: [id, fen prima della mossa dell'avversario, mosse UCI separate da spazi, rating].
 */
export type VocePacchetto = [string, string, string, number]
export type EsercizioConRating = EsercizioLezione & { rating: number }

const base = () => `${import.meta.env.BASE_URL ?? '/'}puzzle/`

/** Quanti esercizi ci sono per tema (null se i pacchetti non ci sono, per esempio in sviluppo). */
export async function caricaIndice(): Promise<Record<string, number> | null> {
  try {
    const r = await fetch(`${base()}indice.json`)
    if (!r.ok) return null
    return ((await r.json()) as { temi: Record<string, number> }).temi
  } catch {
    return null
  }
}

const cache = new Map<string, Promise<EsercizioConRating[]>>()

/** Tutti gli esercizi di un tema, dal più facile al più difficile. */
export function caricaTema(tema: string): Promise<EsercizioConRating[]> {
  let p = cache.get(tema)
  if (!p) {
    p = fetch(`${base()}${tema}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<VocePacchetto[]>) : []))
      .then((voci) => voci.map(daVoce).filter((e): e is EsercizioConRating => !!e))
      .catch(() => [])
    cache.set(tema, p)
  }
  return p
}

/** Nei puzzle di Lichess la prima mossa è dell'avversario: la si gioca e si parte da lì. */
export function daVoce([id, fen, mosse, rating]: VocePacchetto): EsercizioConRating | null {
  const [prima, ...soluzione] = mosse.split(' ')
  if (!prima || !soluzione.length || soluzione.length % 2 === 0) return null
  try {
    const c = new Chess(fen)
    c.move({ from: prima.slice(0, 2), to: prima.slice(2, 4), promotion: prima[4] })
    return { id: `lichess-${id}`, fen: c.fen(), ultima: prima, soluzione, attesa: { cp: null, mate: null }, rating }
  } catch {
    return null
  }
}

/**
 * Sceglie gli esercizi non ancora risolti più vicini al livello, un po' mescolati
 * (entro la stessa fascia di 100 punti) così non escono sempre gli stessi.
 */
export function scegliPerLivello(tutti: EsercizioConRating[], livello: number, fatti: Set<string>, quanti: number, caso = Math.random): EsercizioConRating[] {
  const liberi = tutti.filter((e) => !fatti.has(e.id))
  const fonte = liberi.length ? liberi : tutti // finiti tutti: si ricomincia
  return fonte
    .map((e) => ({ e, d: Math.floor(Math.abs(e.rating - livello) / 100) + caso() }))
    .sort((a, b) => a.d - b.d)
    .slice(0, quanti)
    .map((x) => x.e)
    .sort((a, b) => a.rating - b.rating)
}

/** Livello degli esercizi: come il rating Elo, sale quando risolvi e scende quando sbagli. */
export function aggiornaLivello(livello: number, ratingPuzzle: number, risolto: boolean): number {
  const atteso = 1 / (1 + 10 ** ((ratingPuzzle - livello) / 400))
  const nuovo = livello + 32 * ((risolto ? 1 : 0) - atteso)
  return Math.round(Math.min(2100, Math.max(500, nuovo)))
}

/** Livello di partenza: il tuo rating, ma non oltre 1300 (si alza da solo se risolvi). */
export function livelloIniziale(ratingPartite: number | undefined): number {
  if (!ratingPartite) return 1000
  return Math.round(Math.min(1300, Math.max(600, ratingPartite - 100)))
}
