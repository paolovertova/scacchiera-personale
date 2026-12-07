import { Chess } from 'chess.js'
import type { Classe, Puzzle, ValutazionePosizione } from '../../db/db'
import type { MossaClassificata, MossaGiocata } from '../analisi/classifica'
import { dividiFasi, faseDi } from '../analisi/fasi'
import { applicaLinea } from '../analisi/partita'
import { nuovoSm2 } from './sm2'

/** Errori che diventano puzzle: errori, errori gravi e occasioni perse (non le imprecisioni). */
export const CLASSI_PUZZLE: Classe[] = ['mist', 'miss', 'blun']

/** Mosse di matto per il giocatore che muove nella posizione (positivo = matta lui). */
function mattoPerChiMuove(v: Pick<ValutazionePosizione, 'mate'>, turno: 'w' | 'b') {
  if (!v.mate) return null
  return turno === 'w' ? v.mate : -v.mate
}

/**
 * Soluzione del puzzle presa dalla linea di Stockfish: sempre dispari (finisce con una mia mossa).
 * Con un matto si gioca fino al matto; altrimenti si continua finché la sequenza è forzante
 * (scacchi e catture), al massimo 3 mie mosse.
 */
export function soluzioneDaLinea(fen: string, v: Pick<ValutazionePosizione, 'mate' | 'linea'>): string[] {
  const turno = new Chess(fen).turn()
  const passi = applicaLinea(fen, v.linea, 9)
  if (!passi.length) return []
  const matto = mattoPerChiMuove(v, turno)
  if (matto !== null && matto > 0 && matto <= 5 && passi.length >= matto * 2 - 1) {
    return passi.slice(0, matto * 2 - 1).map((p) => p.uci)
  }
  const forzante = (san: string) => /[x+#]/.test(san)
  let fine = 1
  for (let k = 2; k + 1 <= Math.min(passi.length, 5); k += 2) {
    // continuo solo se la mia mossa precedente era forzante (o lui ha catturato) e anche la prossima lo è
    const precedenteForzante = forzante(passi[k - 2].san) || passi[k - 1].san.includes('x')
    if (!precedenteForzante || !forzante(passi[k].san)) break
    fine = k + 1
  }
  return passi.slice(0, fine).map((p) => p.uci)
}

/**
 * Crea i puzzle dai miei errori di una partita analizzata.
 * Si scartano le posizioni già perse (sotto il 30% di probabilità di vittoria anche con la mossa migliore).
 */
export function generaPuzzle(
  partitaId: string,
  colore: 'w' | 'b',
  mosse: MossaGiocata[],
  posizioni: ValutazionePosizione[],
  classificate: MossaClassificata[],
  temi: Record<number, string[]> = {},
  ora = Date.now(),
): Puzzle[] {
  const fens = mosse.length ? [mosse[0].prima, ...mosse.map((m) => m.dopo)] : []
  const fasi = dividiFasi(fens)
  const puzzle: Puzzle[] = []
  mosse.forEach((m, i) => {
    const c = classificate[i]
    const prima = posizioni[i]
    if (m.colore !== colore || !c || !prima || !CLASSI_PUZZLE.includes(c.classe)) return
    if (c.probPrima < 30 || !prima.migliore || prima.migliore === m.uci) return
    const soluzione = soluzioneDaLinea(m.prima, prima)
    if (!soluzione.length) return
    puzzle.push({
      id: `${partitaId}:${i}`,
      partitaId,
      semimossa: i,
      fen: m.prima,
      soluzione,
      temi: temi[i] ?? [],
      fase: faseDi(i, fasi),
      mossaGiocata: m.uci,
      classe: c.classe,
      attesa: { cp: prima.cp, mate: prima.mate },
      creato: ora,
      tentativi: 0,
      risolti: 0,
      ...nuovoSm2(ora + i), // stessa scadenza, ordine della partita
    })
  })
  return puzzle
}
