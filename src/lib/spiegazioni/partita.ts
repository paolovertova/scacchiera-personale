import type { Classe, ValutazionePosizione } from '../../db/db'
import type { MossaGiocata } from '../analisi/classifica'
import { NOMI_TEMI, spiegaMossa, type Spiegazione, type Tema } from './spiega'

/** Classi per cui ha senso spiegare "perché": imprecisioni ed errori. */
const DA_SPIEGARE: Classe[] = ['inac', 'mist', 'miss', 'blun']

/** Spiegazione della semimossa `i` (posizioni[i] è prima della mossa, posizioni[i+1] dopo). */
export function spiegaSemimossa(mosse: MossaGiocata[], posizioni: ValutazionePosizione[], i: number): Spiegazione | null {
  const m = mosse[i]
  const prima = posizioni[i]
  const dopo = posizioni[i + 1]
  if (!m || !prima || !dopo) return null
  try {
    return spiegaMossa({ fenPrima: m.prima, uci: m.uci, prima, dopo })
  } catch {
    return null // una spiegazione mancante non deve mai rompere la revisione
  }
}

/** Temi di tutti gli errori della partita, per semimossa: salvati con l'analisi per puzzle e statistiche. */
export function temiPartita(mosse: MossaGiocata[], posizioni: ValutazionePosizione[], classi: Classe[]): Record<number, Tema[]> {
  const r: Record<number, Tema[]> = {}
  classi.forEach((c, i) => {
    if (!DA_SPIEGARE.includes(c)) return
    const s = spiegaSemimossa(mosse, posizioni, i)
    if (s?.temi.length) r[i] = s.temi
  })
  return r
}

/** Frasi sui temi che tornano più volte negli errori di un giocatore. */
const RICORRENTI: Partial<Record<Tema, (n: number) => string>> = {
  pezzoInPresa: (n) => `Hai lasciato pezzi in presa ${n} volte: prima di muovere controlla che ogni pezzo sia difeso.`,
  matto: (n) => `Per ${n} volte hai concesso uno scacco matto: controlla sempre gli scacchi dell’avversario.`,
  forchetta: (n) => `Hai subito ${n} forchette: attento alle case da cui un pezzo avversario ne attacca due dei tuoi.`,
  catturaMancata: (n) => `Per ${n} volte non hai preso un pezzo lasciato senza difesa: dopo ogni mossa avversaria cerca le catture.`,
  mattoMancato: (n) => `Hai mancato ${n} scacchi matti: cerca prima scacchi, catture e minacce.`,
  tatticaMancata: (n) => `Ti sono sfuggite ${n} tattiche vincenti.`,
}

export function frasiTemiRicorrenti(temi: Tema[][]): string[] {
  const conta = new Map<Tema, number>()
  for (const t of temi) for (const x of new Set(t)) conta.set(x, (conta.get(x) ?? 0) + 1)
  return [...conta.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([t, n]) => RICORRENTI[t]?.(n) ?? `Tema ricorrente nei tuoi errori: ${NOMI_TEMI[t].toLowerCase()} (${n} volte).`)
}
