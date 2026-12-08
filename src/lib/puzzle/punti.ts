import { Chess } from 'chess.js'
import { db } from '../../db/db'
import { motivoMossa } from '../assistente/conoscenza'
import { sanItaliano } from '../chess/notazione'
import { giocaUci } from '../spiegazioni/geometria'

/* ---------- punti dei puzzle ---------- */

export interface Punteggio {
  punti: number
  /** Da dove vengono i punti, in parole («Al primo colpo +10»). */
  voci: string[]
}

/**
 * I punti di un puzzle: 10 per una mossa da trovare, +5 per ogni mossa in più.
 * Errori e suggerimenti tolgono 3 punti l'uno (almeno 2 se lo risolvi), la soluzione vista vale 0.
 * Al primo colpo c'è il bonus della serie: +2 per ogni puzzle di fila risolto al primo colpo (fino a +10).
 */
export function calcolaPunti(e: { mieMosse: number; errori: number; aiuti: number; soluzioneVista: boolean; serie: number }): Punteggio {
  if (e.soluzioneVista) return { punti: 0, voci: ['Soluzione vista: nessun punto, ma torna presto per riprovarci'] }
  const base = 10 + 5 * Math.max(0, e.mieMosse - 1)
  const voci = [`${e.mieMosse > 1 ? `${e.mieMosse} mosse da trovare` : 'Puzzle risolto'} +${base}`]
  const malus = 3 * (e.errori + e.aiuti)
  let punti = Math.max(2, base - malus)
  if (malus) voci.push(`${[e.errori ? `${e.errori} ${e.errori === 1 ? 'errore' : 'errori'}` : '', e.aiuti ? `${e.aiuti} ${e.aiuti === 1 ? 'suggerimento' : 'suggerimenti'}` : ''].filter(Boolean).join(' e ')} −${base - punti}`)
  if (!e.errori && !e.aiuti) {
    const bonus = Math.min(e.serie, 5) * 2
    if (bonus) {
      punti += bonus
      voci.push(`Serie di ${e.serie + 1} al primo colpo +${bonus}`)
    }
  }
  return { punti, voci }
}

/** Ogni dispositivo scrive i suoi punti in chiavi sue: con la sincronizzazione nessuno sovrascrive l'altro. */
function dispositivo(): string {
  let id = localStorage.getItem('scacchiera-dispositivo')
  if (!id) {
    id = Math.random().toString(36).slice(2, 10)
    localStorage.setItem('scacchiera-dispositivo', id)
  }
  return id
}
const oggi = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

interface PuntiGiorno {
  punti: number
  puzzle: number
  primoColpo: number
}

/** Aggiunge i punti di un puzzle al giorno di oggi (meta "punti:AAAA-MM-GG:dispositivo"). */
export async function aggiungiPunti(punti: number, primoColpo: boolean) {
  const chiave = `punti:${oggi()}:${dispositivo()}`
  const prima = ((await db.meta.get(chiave))?.valore as PuntiGiorno | undefined) ?? { punti: 0, puzzle: 0, primoColpo: 0 }
  await db.meta.put({ chiave, valore: { punti: prima.punti + punti, puzzle: prima.puzzle + 1, primoColpo: prima.primoColpo + (primoColpo ? 1 : 0) } })
}

export interface Totali {
  totale: number
  oggi: number
  settimana: number
  puzzleOggi: number
}

/** I punti di tutti i dispositivi: in tutto, oggi e negli ultimi 7 giorni. */
export async function leggiPunti(): Promise<Totali> {
  const righe = await db.meta.where('chiave').startsWith('punti:').toArray()
  const g = oggi()
  const d7 = new Date()
  d7.setDate(d7.getDate() - 6)
  const da = oggi(d7)
  const t: Totali = { totale: 0, oggi: 0, settimana: 0, puzzleOggi: 0 }
  for (const r of righe) {
    const data = r.chiave.slice(6, 16)
    const v = r.valore as PuntiGiorno
    t.totale += v.punti
    if (data === g) {
      t.oggi += v.punti
      t.puzzleOggi += v.puzzle
    }
    if (data >= da) t.settimana += v.punti
  }
  return t
}

/** I livelli: come i pezzi, dal pedone al re (poi Gran Maestro). */
export const LIVELLI = [
  { nome: 'Pedone', da: 0 },
  { nome: 'Cavallo', da: 150 },
  { nome: 'Alfiere', da: 400 },
  { nome: 'Torre', da: 800 },
  { nome: 'Donna', da: 1500 },
  { nome: 'Re', da: 3000 },
  { nome: 'Gran Maestro', da: 6000 },
]

export function livello(punti: number) {
  let i = 0
  while (i + 1 < LIVELLI.length && punti >= LIVELLI[i + 1].da) i++
  const att = LIVELLI[i]
  const pross = LIVELLI[i + 1]
  return {
    nome: att.nome,
    numero: i + 1,
    prossimo: pross?.nome,
    mancano: pross ? pross.da - punti : 0,
    quota: pross ? (punti - att.da) / (pross.da - att.da) : 1,
  }
}

/* ---------- perché la soluzione funziona ---------- */

/**
 * Spiega le mie mosse della soluzione, una per una: «Cf6+: è una forchetta, attacca insieme il re e la donna».
 * Usa i motivi tattici riconoscibili (scacco, cattura, forchetta, inchiodatura, matto…).
 */
export function spiegaSoluzione(fen: string, soluzione: string[]): string[] {
  const c = new Chess(fen)
  const righe: string[] = []
  for (let i = 0; i < soluzione.length; i++) {
    const prima = c.fen()
    const m = giocaUci(c, soluzione[i])
    if (!m) break
    if (i % 2 === 1) continue // le risposte dell'avversario
    const motivi = motivoMossa(prima, soluzione[i], soluzione.slice(i + 1))
    if (motivi.length) righe.push(`${sanItaliano(m.san)}: ${motivi.slice(0, 2).map((x, k) => (k === 0 ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(' ')}`)
  }
  return righe
}
