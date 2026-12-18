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

export type IdDomanda = 'valutazione' | 'minacce' | 'indizio' | 'migliore' | 'piano' | 'allenare' | 'forti' | 'aiuto' | 'rating' | 'precisione' | 'errori' | 'aperture'

export const DOMANDE: Record<IdDomanda, string> = {
  valutazione: 'Com’è la posizione?',
  minacce: 'Cosa minaccia l’avversario?',
  indizio: 'Dammi un indizio',
  migliore: 'Qual è la mossa migliore?',
  piano: 'Qual è il piano?',
  allenare: 'Su cosa devo lavorare?',
  forti: 'Punti forti e deboli',
  aiuto: 'Cosa sai fare?',
  rating: 'Il mio rating',
  precisione: 'La mia precisione',
  errori: 'I miei errori',
  aperture: 'Le mie aperture',
}

/** Le domande pronte che rispondono con un grafico (al posto della pagina Statistiche). */
export const CON_GRAFICO: Partial<Record<IdDomanda, { testo: string; grafici: string[] }>> = {
  rating: { testo: 'Ecco come va il tuo rating.', grafici: ['elo', 'risultati'] },
  precisione: { testo: 'Ecco la precisione delle tue partite analizzate, in tutto e per fase.', grafici: ['precisione', 'fasi'] },
  errori: { testo: 'Ecco gli errori che fai più spesso e come vanno col tempo che resta sull’orologio.', grafici: ['errori', 'tempo'] },
  aperture: { testo: 'Ecco come ti vanno le aperture (punteggio).', grafici: ['aperture-bianco', 'aperture-nero'] },
}

/** Le domande pronte adatte al contesto. */
export function domandePronte(c: ContestoAssistente | null): { id: string; testo: string }[] {
  const fatti = (c?.fatti ?? []).filter((f) => f.domanda).map((f, i) => ({ id: `fatto:${i}`, testo: f.domanda! }))
  const scacchi: IdDomanda[] = c?.fen ? (c.segreto ? ['indizio', 'minacce', 'piano', 'migliore'] : ['valutazione', 'minacce', 'migliore', 'piano']) : []
  return [...fatti, ...scacchi.map((id) => ({ id, testo: DOMANDE[id] })), ...(c?.fen ? [] : (['rating', 'precisione', 'errori', 'aperture', 'allenare', 'forti'] as const).map((id) => ({ id, testo: DOMANDE[id] }))), { id: 'aiuto', testo: DOMANDE.aiuto }]
}
