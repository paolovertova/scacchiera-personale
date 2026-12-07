import { Chess } from 'chess.js'
import type { ValutazionePosizione } from '../../db/db'
import { probBianco } from '../analisi/valutazione'
import { SOGLIE } from '../analisi/classifica'

export type EsitoMossa = 'giusta' | 'alternativa' | 'sbagliata'

/** Probabilità di vittoria (0-100) per un colore. */
export function probPer(v: Pick<ValutazionePosizione, 'cp' | 'mate'>, colore: 'w' | 'b') {
  const p = probBianco(v)
  return colore === 'w' ? p : 100 - p
}

/**
 * Una mossa diversa dalla soluzione è accettata se Stockfish conferma che vince lo stesso:
 * matto se la soluzione era un matto, altrimenti una perdita sotto la soglia dell'imprecisione.
 */
export function alternativaValida(
  attesa: Pick<ValutazionePosizione, 'cp' | 'mate'>,
  dopo: Pick<ValutazionePosizione, 'cp' | 'mate'>,
  colore: 'w' | 'b',
): boolean {
  const mattoAtteso = attesa.mate !== null && (colore === 'w' ? attesa.mate > 0 : attesa.mate < 0)
  const mattoDopo = dopo.mate !== null && (colore === 'w' ? dopo.mate > 0 : dopo.mate < 0)
  if (mattoAtteso) return mattoDopo
  return 2 * (probPer(attesa, colore) - probPer(dopo, colore)) < SOGLIE.imprecisione
}

/** La mossa dà subito scacco matto? (sempre giusta, anche se non è quella della soluzione) */
export function eMatto(fenDopo: string) {
  return new Chess(fenDopo).isCheckmate()
}
