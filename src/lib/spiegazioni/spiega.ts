import { Chess, type Color } from 'chess.js'
import type { ValutazionePosizione } from '../../db/db'
import { sanItaliano } from '../chess/notazione'
import { avversario, elenco, giocaUci, nomePezzo, VALORE } from './geometria'
import { esitoLinea, mattoSullaTraversa, trovaForchetta, trovaLinea, trovaScoperta } from './temi'

/** Temi riconosciuti: servono per le spiegazioni, per filtrare i puzzle e per le statistiche. */
export type Tema =
  | 'matto'
  | 'primaTraversa'
  | 'mattoMancato'
  | 'pezzoInPresa'
  | 'forchetta'
  | 'inchiodatura'
  | 'infilata'
  | 'scoperta'
  | 'promozione'
  | 'perditaMateriale'
  | 'catturaMancata'
  | 'forchettaMancata'
  | 'tatticaMancata'
  | 'promozioneMancata'

export const NOMI_TEMI: Record<Tema, string> = {
  matto: 'Scacco matto',
  primaTraversa: 'Matto sulla traversa',
  mattoMancato: 'Matto non visto',
  pezzoInPresa: 'Pezzo in presa',
  forchetta: 'Forchetta',
  inchiodatura: 'Inchiodatura',
  infilata: 'Infilata',
  scoperta: 'Attacco di scoperta',
  promozione: 'Promozione',
  perditaMateriale: 'Perdita di materiale',
  catturaMancata: 'Cattura mancata',
  forchettaMancata: 'Forchetta non vista',
  tatticaMancata: 'Tattica non vista',
  promozioneMancata: 'Promozione non vista',
}

const CONSIGLI: Partial<Record<Tema, string>> = {
  matto: 'Quando il tuo re è poco protetto, prima di ogni mossa controlla tutti gli scacchi che può dare l’avversario.',
  primaTraversa: 'Una “casa di fuga” per il re (per esempio spingendo un pedone davanti all’arrocco) evita il matto sulla traversa.',
  mattoMancato: 'Cerca sempre prima scacchi, catture e minacce: a volte portano al matto.',
  pezzoInPresa: 'Prima di muovere, controlla che ogni tuo pezzo sia difeso o al sicuro.',
  forchetta: 'Attento alle case da cui un pezzo avversario (soprattutto il cavallo) può attaccarne due dei tuoi insieme.',
  inchiodatura: 'Evita di lasciare re, donna o torre sulla stessa linea di un alfiere o di una torre avversari.',
  infilata: 'Evita di lasciare re, donna o torre sulla stessa linea di un alfiere o di una torre avversari.',
  scoperta: 'Quando un pezzo avversario sta davanti a un alfiere, una torre o una donna, chiediti cosa succede se si sposta.',
  catturaMancata: 'Dopo ogni mossa dell’avversario chiediti: ha lasciato qualcosa senza difesa?',
  forchettaMancata: 'Cerca le case da cui un tuo pezzo attacca due bersagli insieme.',
  promozione: 'I pedoni avanzati diventano pericolosi: fermali prima che arrivino in fondo.',
  promozioneMancata: 'Un pedone vicino alla promozione vale quasi una donna: spingilo quando puoi.',
}

export interface Spiegazione {
  temi: Tema[]
  frasi: string[]
  consiglio?: string
}

export interface DatiMossa {
  fenPrima: string
  uci: string // mossa giocata
  prima: Pick<ValutazionePosizione, 'cp' | 'mate' | 'linea'> // valutazione prima (con la linea migliore)
  dopo: Pick<ValutazionePosizione, 'cp' | 'mate' | 'linea'> // valutazione dopo (con la risposta migliore dell'avversario)
}

const materialeTesto = (punti: number) =>
  punti >= 8 ? 'la donna' : punti >= 5 ? 'una torre' : punti >= 3 ? 'un pezzo' : punti === 2 ? 'due pedoni' : 'un pedone'

/** Linea in notazione italiana, al massimo `n` mosse. */
const lineaSan = (san: string[], n = 4) => san.slice(0, n).map(sanItaliano).join(' ')

/** Mosse di matto per chi muove: positivo se il Bianco matta. */
const mattoPer = (v: Pick<ValutazionePosizione, 'mate'>, colore: Color) => (v.mate ? (colore === 'w' ? v.mate : -v.mate) : null)

/**
 * Spiega perché una mossa è un errore, con frasi in italiano costruite dai temi tattici
 * trovati nella risposta dell'avversario e nella mossa che si poteva giocare.
 */
export function spiegaMossa(d: DatiMossa): Spiegazione {
  const temi: Tema[] = []
  const frasi: string[] = []
  const base = new Chess(d.fenPrima)
  const io = base.turn()
  const lui = avversario(io)
  const dopo = new Chess(d.fenPrima)
  const giocata = giocaUci(dopo, d.uci)
  if (!giocata) return { temi, frasi }
  const fenDopo = dopo.fen()

  // --- 1. Cosa può fare ora l'avversario ---
  const mattoSubito = mattoPer(d.dopo, lui)
  const risposta = d.dopo.linea[0]
  if (mattoSubito !== null && mattoSubito > 0) {
    temi.push('matto')
    const linea = esitoLinea(fenDopo, d.dopo.linea, io, 99, mattoSubito * 2)
    if (mattoSullaTraversa(linea.fen)) temi.push('primaTraversa')
    frasi.push(
      mattoSubito === 1
        ? `Dopo ${sanItaliano(giocata.san)} l’avversario ha scacco matto: ${lineaSan(linea.san, 1)}.`
        : `Dopo ${sanItaliano(giocata.san)} l’avversario ha uno scacco matto in ${mattoSubito}: ${lineaSan(linea.san, mattoSubito * 2 - 1)}.`,
    )
  } else if (risposta) {
    const prima = new Chess(fenDopo)
    const c = new Chess(fenDopo)
    const r = giocaUci(c, risposta)
    if (r) {
      const esito = esitoLinea(fenDopo, d.dopo.linea, io)
      const forchetta = trovaForchetta(c, r.to)
      const linea = trovaLinea(c, r.to)
      const scoperta = trovaScoperta(prima, c, r.from, r.to)
      if (r.captured && esito.delta <= -1) {
        temi.push('pezzoInPresa')
        const mosso = r.to === giocata.to
        frasi.push(
          mosso
            ? `${maiuscola(nomePezzo(r.captured, r.to))} che hai appena mosso resta in presa: l’avversario ${pronome(r.captured)} cattura con ${sanItaliano(r.san)}.`
            : `Lasci ${nomePezzo(r.captured, r.to)} senza difesa: l’avversario ${pronome(r.captured)} cattura con ${sanItaliano(r.san)}.`,
        )
      } else if (forchetta) {
        temi.push('forchetta')
        frasi.push(`L’avversario risponde con ${sanItaliano(r.san)}: una forchetta che attacca ${elenco(forchetta.map((b) => nomePezzo(b.tipo, b.casa)))}.`)
      } else if (linea) {
        temi.push(linea.tipo)
        frasi.push(
          linea.tipo === 'inchiodatura'
            ? `Con ${sanItaliano(r.san)} l’avversario inchioda ${nomePezzo(linea.davanti.tipo, linea.davanti.casa)}: non può muoversi senza esporre ${nomePezzo(linea.dietro.tipo, linea.dietro.casa)}.`
            : `Con ${sanItaliano(r.san)} l’avversario fa un’infilata: attacca ${nomePezzo(linea.davanti.tipo, linea.davanti.casa)} e, quando si sposta, prende ${nomePezzo(linea.dietro.tipo, linea.dietro.casa)}.`,
        )
      } else if (scoperta) {
        temi.push('scoperta')
        frasi.push(
          scoperta.tipo === 'k'
            ? `${sanItaliano(r.san)} è uno scacco di scoperta: spostandosi, il pezzo avversario apre la linea verso il tuo re.`
            : `${sanItaliano(r.san)} è un attacco di scoperta su ${nomePezzo(scoperta.tipo, scoperta.casa)}.`,
        )
      }
      if (esito.promozione) temi.push('promozione')
      if (esito.delta <= -1) {
        if (temi.length === 0) temi.push('perditaMateriale')
        frasi.push(`Dopo ${lineaSan(esito.san)} perdi ${materialeTesto(-esito.delta)}.`)
      }
    }
  }

  // --- 2. Cosa si poteva fare ---
  const mattoMio = mattoPer(d.prima, io)
  const migliore = d.prima.linea[0]
  if (migliore && migliore !== d.uci) {
    const c = new Chess(d.fenPrima)
    const m = giocaUci(c, migliore)
    if (m) {
      const esito = esitoLinea(d.fenPrima, d.prima.linea, io, 1)
      const giocataEsito = esitoLinea(d.fenPrima, [d.uci, ...d.dopo.linea], io, 1)
      if (mattoMio !== null && mattoMio > 0) {
        temi.push('mattoMancato')
        const lm = esitoLinea(d.fenPrima, d.prima.linea, io, 99, mattoMio * 2 - 1)
        frasi.push(mattoMio === 1 ? `C’era scacco matto: ${lineaSan(lm.san, 1)}!` : `C’era uno scacco matto in ${mattoMio}: ${lineaSan(lm.san, mattoMio * 2 - 1)}.`)
      } else if (m.captured && esito.delta >= 1) {
        temi.push('catturaMancata')
        // "e guadagnare…" solo se il guadagno è diverso dal pezzo catturato
        const extra = materialeTesto(esito.delta) !== materialeTesto(VALORE[m.captured]) ? ` e guadagnare ${materialeTesto(esito.delta)}` : ''
        frasi.push(`Con ${sanItaliano(m.san)} potevi prendere ${nomePezzo(m.captured, m.to)}${extra}.`)
      } else if (trovaForchetta(c, m.to)) {
        const f = trovaForchetta(c, m.to)!
        temi.push('forchettaMancata')
        frasi.push(`Con ${sanItaliano(m.san)} c’era una forchetta su ${elenco(f.map((b) => nomePezzo(b.tipo, b.casa)))}.`)
      } else if (esito.promozione && !giocataEsito.promozione) {
        temi.push('promozioneMancata')
        frasi.push(`La mossa migliore era ${sanItaliano(m.san)}: il pedone arriva a promozione (${lineaSan(esito.san)}).`)
      } else if (esito.delta >= 2 && esito.delta - giocataEsito.delta >= 2) {
        temi.push('tatticaMancata')
        frasi.push(`Con ${sanItaliano(m.san)} avresti guadagnato ${materialeTesto(esito.delta)}: ${lineaSan(esito.san)}.`)
      } else {
        frasi.push(`Era meglio ${sanItaliano(m.san)}${esito.san.length > 1 ? `, per esempio ${lineaSan(esito.san)}` : ''}.`)
      }
    }
  }

  // il matto sulla traversa ha un consiglio più preciso del matto generico
  const principale = temi.includes('primaTraversa') ? 'primaTraversa' : temi.find((t) => CONSIGLI[t])
  return { temi: [...new Set(temi)], frasi, consiglio: principale ? CONSIGLI[principale] : undefined }
}

/** Pronome oggetto: donna e torre sono femminili. */
const pronome = (tipo: string) => (tipo === 'q' || tipo === 'r' ? 'la' : 'lo')

function maiuscola(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

