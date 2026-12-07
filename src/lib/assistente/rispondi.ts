import type { Linea } from '../motore/uci'
import { descriviValutazione, indizio, minacce, occasioni, piano, spiegaMigliore } from './conoscenza'
import type { ContestoAssistente, IdDomanda } from './contesto'

/** Valuta una posizione (Stockfish nell'app, una funzione finta nei test). */
export type Valuta = (fen: string) => Promise<Linea[]>

/** Quanto spesso sbagli per tema (dai tuoi puzzle). */
export type TemiDeboli = () => Promise<{ nome: string; quanti: number }[]>

export const PRESENTAZIONE =
  'Ciao, sono Franci, il tuo allenatore! Ti seguo in tutta l’app: guardo la posizione con Stockfish e ti spiego cosa succede. Tocca una domanda qui sotto' as const

/** Risposte senza intelligenza artificiale: regole sugli scacchi + Stockfish. */
export async function rispostaRegole(id: string, c: ContestoAssistente | null, valuta: Valuta, temi: TemiDeboli, conAi = false): Promise<string> {
  if (id.startsWith('fatto:')) return c?.fatti?.filter((f) => f.domanda)[Number(id.slice(6))]?.testo ?? 'Non ho altro da aggiungere.'
  const domanda = id as IdDomanda
  if (domanda === 'aiuto')
    return [
      'Posso dirti com’è la posizione, cosa minaccia l’avversario, darti un indizio senza svelare la soluzione, spiegarti la mossa migliore e suggerirti un piano.',
      'Nelle aperture ti spiego l’idea delle mosse, nella revisione perché una mossa era un errore.',
      conAi
        ? 'Puoi anche scrivermi una domanda qualsiasi: rispondo con l’aiuto di Gemini, ma le mosse le controlla sempre Stockfish.'
        : 'Se in Impostazioni aggiungi una chiave gratuita di Google Gemini, potrai anche scrivermi domande libere.',
    ].join(' ')
  if (domanda === 'allenare') {
    const t = await temi()
    if (!t.length) return 'Importa e analizza qualche partita: guardando i tuoi errori ti dirò su cosa lavorare.'
    const [primo, ...altri] = t
    return `Il tema in cui sbagli più spesso è ${primo.nome.toLowerCase()} (${primo.quanti} puzzle).${altri.length ? ` Poi vengono ${altri.slice(0, 2).map((x) => x.nome.toLowerCase()).join(' e ')}.` : ''} Nella sezione Impara c’è una lezione apposta, e in Puzzle puoi allenarti proprio su quel tema.`
  }
  const fen = c?.fen
  if (!fen) return 'Qui non vedo una scacchiera. Apri una partita, un puzzle o un’apertura e chiedimi di nuovo.'
  if (domanda === 'minacce') {
    const m = minacce(fen)
    const o = c?.segreto ? [] : occasioni(fen)
    if (!m.length && !o.length) return 'Non vedo minacce immediate: nessun pezzo in presa e nessun matto in vista. Puoi pensare al tuo piano con calma.'
    return [...m, ...o].join(' ')
  }
  if (domanda === 'piano') return piano(fen).join(' ')
  const linee = await valuta(fen)
  const migliore = linee[0]
  if (!migliore) return 'Non riesco a valutare questa posizione, forse la partita è già finita.'
  if (domanda === 'valutazione') return [descriviValutazione(migliore, c?.mioColore), ...minacce(fen).slice(0, 1)].join(' ')
  if (domanda === 'indizio') return migliore.pv[0] ? indizio(fen, migliore.pv[0]) : 'Non ci sono mosse da cercare qui.'
  return spiegaMigliore(fen, migliore, c?.mioColore)
}
