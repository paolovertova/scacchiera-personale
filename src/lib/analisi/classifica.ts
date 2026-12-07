import { Chess, type PieceSymbol, type Square } from 'chess.js'
import type { Classe, ValutazionePosizione } from '../../db/db'
import { probBianco } from './valutazione'

export interface MossaGiocata {
  uci: string
  san: string
  colore: 'w' | 'b'
  prima: string // FEN prima della mossa
  dopo: string // FEN dopo la mossa
  da: string
  a: string
  pezzo: PieceSymbol
  cattura?: PieceSymbol
}

export interface MossaClassificata {
  classe: Classe
  /** Quanto è peggiorata la situazione, in "punti di probabilità" stile Lichess (-100…100): 30 = errore grave. */
  perdita: number
  precisione: number // 0-100, formula di Lichess
  probPrima: number // probabilità di vittoria di chi muove, prima (con la mossa migliore)
  probDopo: number // … e dopo la mossa giocata
  migliore: string | null // mossa migliore in UCI
}

/** Soglie sulla perdita (scala -100…100 delle "winning chances" di Lichess). */
export const SOGLIE = { imprecisione: 10, errore: 20, erroreGrave: 30, eccellente: 4, migliore: 0.5 }

const VALORE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/** Precisione di una singola mossa (Lichess), dalla perdita di probabilità di vittoria 0-100. */
export function precisioneMossa(probPrima: number, probDopo: number): number {
  const perdita = Math.max(0, probPrima - probDopo)
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * perdita) - 3.1669))
}

/**
 * Sacrificio: il pezzo mosso (non pedone né re) resta dove l'avversario può prenderlo
 * senza perdere nulla (non difeso, o attaccato da un pezzo che vale meno) e non era uno scambio.
 */
export function eSacrificio(m: Pick<MossaGiocata, 'dopo' | 'a' | 'pezzo' | 'cattura' | 'colore'>): boolean {
  if (m.pezzo === 'p' || m.pezzo === 'k') return false
  const valore = VALORE[m.pezzo]
  if ((m.cattura ? VALORE[m.cattura] : 0) >= valore) return false
  const c = new Chess(m.dopo)
  const nemico = m.colore === 'w' ? 'b' : 'w'
  const attaccanti = c.attackers(m.a as Square, nemico)
  if (attaccanti.length === 0) return false
  const minimo = Math.min(...attaccanti.map((s) => VALORE[c.get(s)!.type] || 100))
  return c.attackers(m.a as Square, m.colore).length === 0 || minimo < valore
}

const pov = (prob: number, colore: 'w' | 'b') => (colore === 'w' ? prob : 100 - prob)

/**
 * Classifica tutte le mosse. `posizioni[i]` è la valutazione prima della mossa i,
 * `posizioni[i+1]` quella dopo. Le categorie seguono lo stile di Chess.com, le soglie quelle di Lichess.
 */
export function classificaPartita(mosse: MossaGiocata[], posizioni: ValutazionePosizione[]): MossaClassificata[] {
  const esito: MossaClassificata[] = []
  for (let i = 0; i < mosse.length; i++) {
    const m = mosse[i]
    const prima = posizioni[i]
    const dopo = posizioni[i + 1]
    const probPrima = pov(probBianco(prima), m.colore)
    const probDopo = pov(probBianco(dopo), m.colore)
    // Scala "winning chances" (-100…100): il doppio della differenza di probabilità
    const perdita = Math.max(0, 2 * (probPrima - probDopo))
    const precisione = precisioneMossa(probPrima, probDopo)
    const eLaMigliore = prima.migliore === m.uci

    let classe: Classe
    if (perdita >= SOGLIE.erroreGrave) classe = 'blun'
    else if (perdita >= SOGLIE.errore) classe = 'mist'
    else if (perdita >= SOGLIE.imprecisione) classe = 'inac'
    else if (eLaMigliore || perdita <= SOGLIE.migliore) classe = 'best'
    else if (perdita <= SOGLIE.eccellente) classe = 'exc'
    else classe = 'good'

    // Occasione persa: l'avversario aveva appena sbagliato e non ne approfitto
    const precedente = esito[i - 1]
    if ((classe === 'inac' || classe === 'mist') && precedente && precedente.perdita >= SOGLIE.errore) classe = 'miss'

    if (classe === 'best' && eLaMigliore) {
      const mosseLegali = new Chess(m.prima).moves().length
      // Grande mossa: l'unica che tiene, la seconda scelta era molto peggio
      if (mosseLegali > 1 && prima.seconda) {
        const probSeconda = pov(probBianco(prima.seconda), m.colore)
        if (2 * (probPrima - probSeconda) >= SOGLIE.errore && probPrima >= 25 && probPrima <= 92) classe = 'great'
      }
    }
    // Brillante: un sacrificio corretto, che non lascia in svantaggio e non era già partita vinta
    if ((classe === 'best' || classe === 'great' || classe === 'exc') && perdita <= 2 && probDopo >= 50 && probPrima <= 95 && eSacrificio(m)) {
      classe = 'bril'
    }
    esito.push({ classe, perdita, precisione, probPrima, probDopo, migliore: prima.migliore })
  }
  return esito
}
