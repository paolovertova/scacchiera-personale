/** Frecce e cerchi disegnati a mano sulla scacchiera (in modalità disegno, col dito). */
export type Pennello = 'green' | 'red' | 'blue' | 'yellow'
export interface Forma {
  orig: string
  dest?: string
  brush: string
}

const COLONNE = 'abcdefgh'

/**
 * Converte un punto (relativo all'angolo in alto a sinistra della scacchiera) nella casa toccata.
 * Restituisce null se il punto è fuori dalla scacchiera.
 */
export function casaDaPunto(
  x: number,
  y: number,
  lato: number,
  orientamento: 'white' | 'black',
): string | null {
  if (lato <= 0 || x < 0 || y < 0 || x >= lato || y >= lato) return null
  const col = Math.floor((x / lato) * 8)
  const riga = Math.floor((y / lato) * 8)
  return orientamento === 'white'
    ? `${COLONNE[col]}${8 - riga}`
    : `${COLONNE[7 - col]}${riga + 1}`
}

/**
 * Aggiunge o toglie una forma: se esiste già una freccia (o un cerchio) uguale la rimuove,
 * altrimenti la aggiunge con il pennello scelto. Stessa casa di partenza e arrivo = cerchio.
 */
export function alternaForma(forme: Forma[], orig: string, dest: string, pennello: Pennello): Forma[] {
  const cerchio = orig === dest
  const i = forme.findIndex((f) => f.orig === orig && (cerchio ? !f.dest : f.dest === dest))
  if (i >= 0) return forme.filter((_, k) => k !== i)
  return [...forme, cerchio ? { orig, brush: pennello } : { orig, dest, brush: pennello }]
}
