import type { Color } from 'chess.js'

/** Un'informazione che la pagina dà all'allenatore, con la domanda che la fa comparire. */
export interface Fatto {
  domanda?: string // se c'è, diventa un pulsante "domanda pronta"
  testo: string
}

/** Cosa sta succedendo sullo schermo: lo fornisce la pagina attiva. */
export interface ContestoAssistente {
  pagina: string // per l'AI: "Revisione della partita", "Puzzle", …
  fen?: string
  mioColore?: Color
  /** Mosse giocate finora (SAN italiana), per l'AI. */
  mosse?: string
  /** Allenamento in corso: niente soluzione se non la chiedi esplicitamente. */
  segreto?: boolean
  fatti?: Fatto[]
}

export type IdDomanda = 'valutazione' | 'minacce' | 'indizio' | 'migliore' | 'piano' | 'allenare' | 'forti' | 'aiuto'

export const DOMANDE: Record<IdDomanda, string> = {
  valutazione: 'Com’è la posizione?',
  minacce: 'Cosa minaccia l’avversario?',
  indizio: 'Dammi un indizio',
  migliore: 'Qual è la mossa migliore?',
  piano: 'Qual è il piano?',
  allenare: 'Su cosa devo lavorare?',
  forti: 'Punti forti e deboli',
  aiuto: 'Cosa sai fare?',
}

/** Le domande pronte adatte al contesto. */
export function domandePronte(c: ContestoAssistente | null): { id: string; testo: string }[] {
  const fatti = (c?.fatti ?? []).filter((f) => f.domanda).map((f, i) => ({ id: `fatto:${i}`, testo: f.domanda! }))
  const scacchi: IdDomanda[] = c?.fen ? (c.segreto ? ['indizio', 'minacce', 'piano', 'migliore'] : ['valutazione', 'minacce', 'migliore', 'piano']) : []
  return [...fatti, ...scacchi.map((id) => ({ id, testo: DOMANDE[id] })), ...(c?.fen ? [] : (['allenare', 'forti'] as const).map((id) => ({ id, testo: DOMANDE[id] }))), { id: 'aiuto', testo: DOMANDE.aiuto }]
}
