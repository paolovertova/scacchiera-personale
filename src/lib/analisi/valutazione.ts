import type { ValutazionePosizione } from '../../db/db'

/** Probabilità di vittoria (0-100) dai centipedoni, formula di Lichess. */
export function probVittoria(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

/** Centipedoni "effettivi": un matto vale quasi 10000, più è vicino più vale. */
export function cpEffettivi(v: Pick<ValutazionePosizione, 'cp' | 'mate'>): number {
  if (v.mate !== null && v.mate !== undefined) return Math.sign(v.mate) * (10000 - Math.min(99, Math.abs(v.mate)) * 10)
  return Math.max(-10000, Math.min(10000, v.cp ?? 0))
}

/** Probabilità di vittoria del Bianco (0-100) per una posizione valutata. */
export function probBianco(v: Pick<ValutazionePosizione, 'cp' | 'mate'>): number {
  return probVittoria(cpEffettivi(v))
}

/** Testo della valutazione per l'utente: +1.2, −0.8, M3, −M2, # (matto sulla scacchiera). */
export function formattaValutazione(v: Pick<ValutazionePosizione, 'cp' | 'mate'>): string {
  if (v.mate !== null && v.mate !== undefined) return `${v.mate < 0 ? '−' : ''}M${Math.abs(v.mate)}`
  const cp = v.cp ?? 0
  if (Math.abs(cp) >= 10000) return '#'
  const p = cp / 100
  if (Math.abs(p) < 0.05) return '0.0'
  return `${p > 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}`
}
