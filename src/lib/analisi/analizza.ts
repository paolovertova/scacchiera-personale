import { Chess } from 'chess.js'
import type { Analisi, Classe, ValutazionePosizione } from '../../db/db'
import type { Valutazione } from '../motore/motore'
import { classificaPartita } from './classifica'
import { temiPartita } from '../spiegazioni/partita'
import { mosseDaPgn } from './partita'
import { precisionePartita } from './precisione'
import { probBianco } from './valutazione'

/** Funzione di ricerca: nell'app è Stockfish, nei test una finta. */
export type Cerca = (fen: string) => Promise<Valutazione>

/** Valutazione delle posizioni già finite: niente motore. */
export function valutaFinale(fen: string): ValutazionePosizione | null {
  const c = new Chess(fen)
  if (c.isCheckmate()) return { cp: c.turn() === 'w' ? -10000 : 10000, mate: null, migliore: null, linea: [] }
  if (c.isDraw() || c.isStalemate()) return { cp: 0, mate: null, migliore: null, linea: [] }
  return null
}

export function daValutazione(v: Valutazione): ValutazionePosizione {
  const [prima, seconda] = v.linee
  return {
    cp: prima?.cp ?? 0,
    mate: prima?.mate ?? null,
    migliore: prima?.pv[0] ?? null,
    linea: prima?.pv.slice(0, 12) ?? [],
    ...(seconda?.pv[0] ? { seconda: { cp: seconda.cp, mate: seconda.mate, mossa: seconda.pv[0] } } : {}),
  }
}

/** Conta le classi per colore. */
export function contaClassi(classi: Classe[], colori: ('w' | 'b')[]): { w: Partial<Record<Classe, number>>; b: Partial<Record<Classe, number>> } {
  const r: { w: Partial<Record<Classe, number>>; b: Partial<Record<Classe, number>> } = { w: {}, b: {} }
  classi.forEach((c, i) => {
    const lato = r[colori[i]]
    lato[c] = (lato[c] ?? 0) + 1
  })
  return r
}

/**
 * Analizza tutte le posizioni di una partita e calcola classi e precisione.
 * Le posizioni di matto o patta non passano dal motore.
 */
export async function analizzaPartita(
  partitaId: string,
  pgn: string,
  cerca: Cerca,
  profondita: number,
  onProgresso?: (fatte: number, totali: number) => void,
  annullata?: () => boolean,
): Promise<Analisi | null> {
  const { mosse, fens } = mosseDaPgn(pgn)
  const posizioni: ValutazionePosizione[] = []
  for (let i = 0; i < fens.length; i++) {
    if (annullata?.()) return null
    posizioni.push(valutaFinale(fens[i]) ?? daValutazione(await cerca(fens[i])))
    onProgresso?.(i + 1, fens.length)
  }
  const classificate = classificaPartita(mosse, posizioni)
  const colori = mosse.map((m) => m.colore)
  return {
    partitaId,
    profondita,
    posizioni,
    precisione: precisionePartita(posizioni.map(probBianco), classificate, colori),
    conteggi: contaClassi(classificate.map((c) => c.classe), colori),
    temi: temiPartita(mosse, posizioni, classificate.map((c) => c.classe)),
    creata: Date.now(),
  }
}
