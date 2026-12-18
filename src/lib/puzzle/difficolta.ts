import type { Puzzle } from '../../db/db'

/** Difficoltà dei puzzle scelta da te: 1 facile, 2 media, 3 difficile. */
export type LivelloPuzzle = 1 | 2 | 3

export const NOMI_LIVELLO: Record<LivelloPuzzle, string> = { 1: 'Facile', 2: 'Media', 3: 'Difficile' }

/** Quante mosse tue al massimo per livello: al facile basta trovare la prima. */
const MOSSE_MAX: Record<LivelloPuzzle, number> = { 1: 1, 2: 2, 3: 3 }

/** Le mie mosse nella soluzione (la soluzione finisce sempre con una mia mossa). */
export const mieMosse = (p: Pick<Puzzle, 'soluzione'>) => Math.ceil(p.soluzione.length / 2)

/**
 * Quanto è difficile un puzzle, a occhio: più mosse da trovare = più difficile;
 * un matto è più facile da vedere; un «errore» semplice (non grave) è più sottile.
 */
export function difficolta(p: Pick<Puzzle, 'soluzione' | 'classe' | 'attesa'>): number {
  return mieMosse(p) * 2 + (p.attesa?.mate ? -1 : 0) + (p.classe === 'mist' ? 1 : 0)
}

/** Il puzzle accorciato per il livello: si gioca solo fino alla mossa giusta numero N. */
export function perLivello(p: Puzzle, l: LivelloPuzzle): Puzzle {
  const max = MOSSE_MAX[l] * 2 - 1
  return p.soluzione.length > max ? { ...p, soluzione: p.soluzione.slice(0, max) } : p
}

/** Al livello facile prima i puzzle più semplici, al difficile prima quelli più duri; alla media l'ordine resta. */
export function ordinaPerLivello(elenco: Puzzle[], l: LivelloPuzzle): Puzzle[] {
  if (l === 2) return elenco
  const segno = l === 1 ? 1 : -1
  return elenco
    .map((p, i) => ({ p, i, d: difficolta(p) }))
    .sort((a, b) => segno * (a.d - b.d) || a.i - b.i)
    .map((x) => x.p)
}

/** Dopo un puzzle dici com'era: facile sale di livello, difficile scende, giusto resta. */
export function nuovoLivello(l: LivelloPuzzle, com: 'facile' | 'giusto' | 'difficile'): LivelloPuzzle {
  if (com === 'facile') return Math.min(3, l + 1) as LivelloPuzzle
  if (com === 'difficile') return Math.max(1, l - 1) as LivelloPuzzle
  return l
}
