import type { Classe, Fase } from '../../db/db'
import { sanItaliano, numeroMossa } from '../chess/notazione'
import type { MossaClassificata, MossaGiocata } from './classifica'
import { dividiFasi, faseDi } from './fasi'
import { sanDaUci } from './partita'
import { NOMI_TEMI, type Tema } from '../spiegazioni/spiega'
import { frasiTemiRicorrenti } from '../spiegazioni/partita'

export const INFO_CLASSI: Record<Classe, { nome: string; simbolo: string; colore: string; plurale: string }> = {
  bril: { nome: 'Brillante', plurale: 'Brillanti', simbolo: '!!', colore: 'var(--c-bril)' },
  great: { nome: 'Grande mossa', plurale: 'Grandi mosse', simbolo: '!', colore: 'var(--c-great)' },
  best: { nome: 'Migliore', plurale: 'Migliori', simbolo: '★', colore: 'var(--c-best)' },
  exc: { nome: 'Eccellente', plurale: 'Eccellenti', simbolo: '👍', colore: 'var(--c-exc)' },
  good: { nome: 'Buona', plurale: 'Buone', simbolo: '✓', colore: 'var(--c-good)' },
  inac: { nome: 'Imprecisione', plurale: 'Imprecisioni', simbolo: '?!', colore: 'var(--c-inac)' },
  mist: { nome: 'Errore', plurale: 'Errori', simbolo: '?', colore: 'var(--c-mist)' },
  miss: { nome: 'Occasione persa', plurale: 'Occasioni perse', simbolo: '✗', colore: 'var(--c-miss)' },
  blun: { nome: 'Errore grave', plurale: 'Errori gravi', simbolo: '??', colore: 'var(--c-blun)' },
}

export const ORDINE_CLASSI: Classe[] = ['bril', 'great', 'best', 'exc', 'good', 'inac', 'mist', 'miss', 'blun']
export const CLASSI_ERRORE: Classe[] = ['inac', 'mist', 'miss', 'blun']

export interface MomentoChiave {
  indice: number // semimossa (0 = prima mossa)
  classe: Classe
  perdita: number
  testo: string
}

export interface Riepilogo {
  perFase: Partial<Record<Fase, { precisione: number; errori: number; mosse: number }>>
  momenti: MomentoChiave[]
  frasi: string[]
  inizioFasi: { mediogioco: number | null; finale: number | null }
}

const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const NOMI_FASE: Record<Fase, string> = { apertura: "l'apertura", mediogioco: 'il mediogioco', finale: 'il finale' }

function descriviMossa(m: MossaGiocata, i: number) {
  return `${numeroMossa(i)} ${sanItaliano(m.san)}`
}

/**
 * Riepilogo "da allenatore": precisione per fase, momenti chiave e qualche frase in italiano.
 * `colore` = con che colore giocavo (null: si commentano le mosse del Bianco).
 */
export function riepilogoPartita(
  mosse: MossaGiocata[],
  classificate: MossaClassificata[],
  fens: string[],
  colore: 'w' | 'b' | null,
  temi: Record<number, Tema[]> = {},
): Riepilogo {
  const io = colore ?? 'w'
  const inizioFasi = dividiFasi(fens)
  const perFase: Riepilogo['perFase'] = {}
  const raccolta: Record<Fase, { acc: number[]; errori: number }> = { apertura: { acc: [], errori: 0 }, mediogioco: { acc: [], errori: 0 }, finale: { acc: [], errori: 0 } }
  mosse.forEach((m, i) => {
    if (m.colore !== io) return
    const f = faseDi(i, inizioFasi)
    raccolta[f].acc.push(classificate[i].precisione)
    if (['mist', 'miss', 'blun'].includes(classificate[i].classe)) raccolta[f].errori++
  })
  for (const f of ['apertura', 'mediogioco', 'finale'] as Fase[]) {
    if (raccolta[f].acc.length) perFase[f] = { precisione: Math.round(media(raccolta[f].acc)), errori: raccolta[f].errori, mosse: raccolta[f].acc.length }
  }

  const momenti: MomentoChiave[] = mosse
    .map((m, i) => ({ m, i, c: classificate[i] }))
    .filter(({ m, c }) => m.colore === io && ['mist', 'miss', 'blun'].includes(c.classe))
    .sort((a, b) => b.c.perdita - a.c.perdita)
    .slice(0, 3)
    .sort((a, b) => a.i - b.i)
    .map(({ m, i, c }) => {
      const meglio = c.migliore ? sanDaUci(m.prima, c.migliore) : null
      return {
        indice: i,
        classe: c.classe,
        perdita: c.perdita,
        testo: `${descriviMossa(m, i)}${INFO_CLASSI[c.classe].simbolo === '✗' ? '' : INFO_CLASSI[c.classe].simbolo}${temi[i]?.length ? ` (${NOMI_TEMI[temi[i][0]].toLowerCase()})` : ''}${meglio ? `: era meglio ${sanItaliano(meglio)}` : ''}`,
      }
    })

  // Frasi del riepilogo
  const frasi: string[] = []
  const fasi = (Object.keys(perFase) as Fase[]).filter((f) => perFase[f]!.mosse >= 3)
  const migliore = [...fasi].sort((a, b) => perFase[b]!.precisione - perFase[a]!.precisione)[0]
  const peggiore = [...fasi].sort((a, b) => perFase[a]!.precisione - perFase[b]!.precisione)[0]
  if (migliore && perFase[migliore]!.precisione >= 80) frasi.push(`Hai giocato bene ${NOMI_FASE[migliore]} (${perFase[migliore]!.precisione}% di precisione).`)
  if (peggiore && peggiore !== migliore && perFase[peggiore]!.precisione < 75) {
    const e = perFase[peggiore]!.errori
    frasi.push(`Il punto debole è stato ${NOMI_FASE[peggiore]}${e ? `, con ${e === 1 ? 'un errore' : `${e} errori`}` : ''}: ${perFase[peggiore]!.precisione}% di precisione.`)
  }
  const gravi = momenti.filter((m) => m.classe === 'blun')
  if (momenti.length) {
    const decisivo = [...momenti].sort((a, b) => b.perdita - a.perdita)[0]
    frasi.push(`Il momento decisivo: ${decisivo.testo}.`)
  } else frasi.push('Nessun errore grave: ottima partita!')
  // Temi che tornano nei miei errori: frasi mirate al posto del consiglio generico
  const ricorrenti = frasiTemiRicorrenti(mosse.map((m, i) => (m.colore === io ? (temi[i] ?? []) : [])))
  frasi.push(...ricorrenti)
  if (gravi.length >= 2 && ricorrenti.length === 0) frasi.push('Prima di ogni mossa controlla cosa può catturare o minacciare l’avversario: eviterai molti errori gravi.')

  // Errori dell'avversario sfruttati
  let suoiErrori = 0
  let sfruttati = 0
  mosse.forEach((m, i) => {
    if (m.colore === io || classificate[i].perdita < 20) return
    suoiErrori++
    const risposta = classificate[i + 1]
    if (risposta && risposta.perdita < 10) sfruttati++
  })
  if (suoiErrori > 0) {
    frasi.push(
      sfruttati === suoiErrori
        ? `L'avversario ha sbagliato ${suoiErrori === 1 ? 'una volta' : `${suoiErrori} volte`} e hai sempre risposto bene.`
        : `L'avversario ha sbagliato ${suoiErrori === 1 ? 'una volta' : `${suoiErrori} volte`}: ${sfruttati === 0 ? 'non hai approfittato dei suoi errori' : `ne hai sfruttati ${sfruttati}`}. Dopo una sua mossa sbagliata cerca la punizione!`,
    )
  }
  return { perFase, momenti, frasi, inizioFasi }
}
