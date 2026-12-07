/**
 * Notazione italiana: Re, Donna, Torre, Alfiere, Cavallo.
 * Le lettere dei pezzi in SAN inglese (K Q R B N) diventano R D T A C.
 * Le colonne (a-h) sono minuscole, quindi non vengono toccate.
 */
const PEZZI: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' }

export function sanItaliano(san: string): string {
  return san.replace(/[KQRBN]/g, (c) => PEZZI[c])
}

/** Numero di mossa da indice di semimossa (0 = prima mossa del Bianco): "1." oppure "1…" */
export function numeroMossa(semimossa: number): string {
  return `${Math.floor(semimossa / 2) + 1}${semimossa % 2 === 0 ? '.' : '…'}`
}
