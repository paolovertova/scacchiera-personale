import { Chess } from 'chess.js'
import type { ValutazionePosizione } from '../../db/db'
import { descriviValutazione, motivoMossa } from '../assistente/conoscenza'
import { sanItaliano } from '../chess/notazione'
import { giocaUci } from '../spiegazioni/geometria'
import { spiegaMossa } from '../spiegazioni/spiega'

/**
 * Perché la mossa provata nel puzzle non va: la risposta migliore dell'avversario
 * (trovata da Stockfish) e i temi tattici, senza svelare la soluzione.
 */
export function percheSbagliata(
  fenPrima: string,
  uci: string,
  attesa: { cp: number | null; mate: number | null } | undefined,
  soluzione: string[],
  dopo: ValutazionePosizione | null,
): string {
  const io = new Chess(fenPrima).turn()
  if (dopo && dopo.linea.length) {
    const s = spiegaMossa({
      fenPrima,
      uci,
      prima: {
        cp: attesa?.cp ?? null,
        mate: attesa?.mate ?? null,
        linea: soluzione,
      },
      dopo: { cp: dopo.cp, mate: dopo.mate, linea: dopo.linea },
    })
    // Le frasi che parlano della mossa giusta la svelerebbero: tengo quelle sulla risposta dell'avversario
    const frasi = s.frasi.filter((f) => !/si poteva|era meglio|potevi|la mossa giusta|invece/i.test(f))
    if (frasi.length) return frasi.slice(0, 2).join(' ')
    // Altrimenti racconto la risposta migliore dell'avversario
    const c = new Chess(fenPrima)
    if (giocaUci(c, uci)) {
      const risposta = giocaUci(new Chess(c.fen()), dopo.linea[0])
      if (risposta) {
        // solo motivi forti (catture, scacchi, forchette, matti), non il semplice attacco a un pedone
        const motivi = motivoMossa(c.fen(), dopo.linea[0], dopo.linea.slice(1)).filter((x) => !/^Attacca il pedone/.test(x))
        if (motivi.length) return `L’avversario risponderebbe ${sanItaliano(risposta.san)}: ${motivi[0].charAt(0).toLowerCase()}${motivi[0].slice(1)}`
      }
    }
    // Nessuna tattica evidente: la mossa non è un disastro, ma spreca l'occasione
    return `Non perdi nulla subito, ma lasci sfuggire l’occasione. ${descriviValutazione(dopo, io)} Cerca qualcosa di più forte: scacchi, catture e minacce.`
  }
  return 'Non è la mossa giusta. Guarda bene scacchi, catture e minacce.'
}
