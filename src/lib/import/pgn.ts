import { Chess } from 'chess.js'
import type { Cadenza, Partita, Risultato } from '../../db/db'
import { coloreGiocatore } from '../chess/giocatore'

/** Errore con un messaggio in italiano da mostrare così com'è. */
export class ErroreImport extends Error {}

/**
 * Divide un file PGN con più partite. Una nuova partita comincia quando compare
 * un'intestazione [Tag "..."] dopo che la partita precedente ha già avuto delle mosse,
 * oppure dopo il risultato finale (1-0, 0-1, 1/2-1/2, *).
 */
export function dividiPgn(testo: string): string[] {
  const righe = testo.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n')
  const partite: string[] = []
  let corrente: string[] = []
  let haMosse = false
  for (const riga of righe) {
    const t = riga.trim()
    if (t.startsWith('[') && haMosse) {
      partite.push(corrente.join('\n').trim())
      corrente = []
      haMosse = false
    }
    if (t && !t.startsWith('[') && !t.startsWith('%')) haMosse = true
    corrente.push(riga)
    // Anche il risultato finale chiude la partita (utile per PGN incollati senza intestazioni)
    if (haMosse && /(?:^|\s)(?:1-0|0-1|1\/2-1\/2|\*)$/.test(t)) {
      partite.push(corrente.join('\n').trim())
      corrente = []
      haMosse = false
    }
  }
  if (corrente.join('').trim()) partite.push(corrente.join('\n').trim())
  return partite.filter((p) => p.length > 0)
}

/** Secondi rimasti dopo ogni semimossa, dai commenti [%clk h:mm:ss]. */
export function leggiOrologio(pgn: string): number[] {
  const tempi: number[] = []
  const re = /\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g
  for (const m of pgn.matchAll(re)) tempi.push(+m[1] * 3600 + +m[2] * 60 + parseFloat(m[3]))
  return tempi
}

/** Legge il tag TimeControl ("600", "180+2", "1/86400" per le partite per corrispondenza). */
export function leggiCadenza(timeControl: string | undefined): { cadenza: Cadenza; tempoBase?: number; incremento?: number } {
  const tc = (timeControl ?? '').trim()
  if (tc.includes('/')) return { cadenza: 'daily' }
  const m = tc.match(/^(\d+)(?:\+(\d+))?$/)
  if (!m) return { cadenza: 'rapid' }
  const tempoBase = +m[1]
  const incremento = m[2] ? +m[2] : 0
  // Stima della durata su 40 mosse, come fanno Chess.com e Lichess
  const totale = tempoBase + 40 * incremento
  const cadenza: Cadenza = totale < 180 ? 'bullet' : totale < 600 ? 'blitz' : 'rapid'
  return { cadenza, tempoBase, incremento }
}

/** Nome dell'apertura dal tag Opening (Lichess) o dall'indirizzo ECOUrl (Chess.com). */
export function leggiApertura(h: Record<string, string>): string | undefined {
  if (h.Opening && h.Opening !== '?') return h.Opening
  const url = h.ECOUrl
  if (!url) return undefined
  const coda = decodeURIComponent(url.split('/openings/')[1] ?? '')
  // ".../Caro-Kann-Defense-Advance-Variation-3...c5": tolgo le mosse finali
  const nome = coda.replace(/-\d+\..*$/, '').replace(/-/g, ' ').trim()
  return nome || undefined
}

const MOTIVI: [RegExp, string][] = [
  [/timeout vs insufficient|time vs insufficient/i, 'tempo con materiale insufficiente'],
  [/checkmate/i, 'scacco matto'],
  [/resign/i, 'per abbandono'],
  [/abandon/i, 'partita abbandonata'],
  [/time|timeout/i, 'per tempo'],
  [/agreement|agreed/i, "patta d'accordo"],
  [/repetition/i, 'per ripetizione'],
  [/stalemate/i, 'per stallo'],
  [/insufficient/i, 'materiale insufficiente'],
  [/50/i, 'regola delle 50 mosse'],
]

/** Come è finita la partita, in italiano. */
export function leggiMotivo(terminazione: string | undefined, chess: Chess, esito: string): string | undefined {
  if (chess.isCheckmate()) return 'scacco matto'
  if (chess.isStalemate()) return 'per stallo'
  for (const [re, testo] of MOTIVI) if (terminazione && re.test(terminazione)) return testo
  if (esito === '1-0' || esito === '0-1') return 'per abbandono'
  return undefined
}

/** Data di fine partita: preferisce i tag UTC di Chess.com, poi Date. 0 se sconosciuta. */
export function leggiData(h: Record<string, string>): number {
  const giorno = h.EndDate ?? h.UTCDate ?? h.Date
  if (!giorno || !/^\d{4}\.\d{2}\.\d{2}$/.test(giorno)) return 0
  const ora = (h.EndDate ? h.EndTime : h.UTCTime) ?? '00:00:00'
  const t = Date.parse(`${giorno.replace(/\./g, '-')}T${/^\d{2}:\d{2}:\d{2}$/.test(ora) ? ora : '00:00:00'}Z`)
  return Number.isNaN(t) ? 0 : t
}

/** Indirizzo univoco della partita se il PGN lo contiene (Chess.com o Lichess). */
export function leggiLink(h: Record<string, string>): string | undefined {
  for (const v of [h.Link, h.Site, h.GameURL]) {
    if (!v) continue
    const cc = v.match(/^https?:\/\/(?:www\.)?chess\.com\/game\/(live|daily)\/(\d+)/)
    if (cc) return `https://www.chess.com/game/${cc[1]}/${cc[2]}`
    const li = v.match(/^https?:\/\/lichess\.org\/([A-Za-z0-9]{8})/)
    if (li) return `https://lichess.org/${li[1]}`
  }
  return undefined
}

/** Hash FNV-1a (64 bit simulati con due passate da 32): per riconoscere lo stesso PGN incollato due volte. */
export function hashTesto(testo: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193 ^ 0x5bd1e995
  for (let i = 0; i < testo.length; i++) {
    const c = testo.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193)
    h2 = Math.imul(h2 ^ c, 0x5bd1e995)
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')
}

export function risultatoPerMe(esito: string, colore: 'w' | 'b' | null): Risultato {
  if (esito === '1/2-1/2') return 'patta'
  if (!colore || (esito !== '1-0' && esito !== '0-1')) return 'sconosciuto'
  return (esito === '1-0') === (colore === 'w') ? 'vinta' : 'persa'
}

const numero = (v: string | undefined) => (v && /^\d+$/.test(v) ? +v : undefined)

export interface OpzioniPgn {
  username: string
  /** Se lo username non compare nel PGN, si può indicare il colore a mano. */
  colore?: 'w' | 'b'
  fonte?: Partita['fonte']
  ora?: number
}

/** Trasforma il testo di una partita PGN in un record Partita. Lancia ErroreImport se non è valido. */
export function analizzaPgn(pgn: string, opzioni: OpzioniPgn): Partita {
  const chess = new Chess()
  try {
    chess.loadPgn(pgn)
  } catch {
    throw new ErroreImport('Il PGN contiene una mossa non valida o non è leggibile.')
  }
  const semimosse = chess.history().length
  if (semimosse === 0) throw new ErroreImport('La partita non contiene mosse.')
  const h = chess.getHeaders()
  const bianco = h.White && h.White !== '?' ? h.White : 'Bianco'
  const nero = h.Black && h.Black !== '?' ? h.Black : 'Nero'
  const colore = coloreGiocatore(h, opzioni.username) ?? opzioni.colore ?? null
  const esito = ['1-0', '0-1', '1/2-1/2'].includes(h.Result) ? h.Result : '*'
  const link = leggiLink(h)
  const fonte = opzioni.fonte ?? (link?.includes('chess.com') ? 'chesscom' : link?.includes('lichess') ? 'lichess' : 'pgn')
  const orologio = leggiOrologio(pgn)
  const eloBianco = numero(h.WhiteElo)
  const eloNero = numero(h.BlackElo)
  const evento = h.Event ?? ''

  return {
    id: link ?? `pgn:${hashTesto([bianco, nero, h.Date ?? '', chess.history().join(' ')].join('|'))}`,
    fonte,
    pgn: pgn.trim(),
    data: leggiData(h),
    ...leggiCadenza(h.TimeControl),
    valutata: !/casual|amichevole|unrated/i.test(evento),
    colore,
    bianco,
    nero,
    eloBianco,
    eloNero,
    avversario: colore === 'w' ? nero : colore === 'b' ? bianco : `${bianco} – ${nero}`,
    eloMio: colore === 'w' ? eloBianco : colore === 'b' ? eloNero : undefined,
    eloAvversario: colore === 'w' ? eloNero : colore === 'b' ? eloBianco : undefined,
    risultato: risultatoPerMe(esito, colore),
    esito,
    motivo: leggiMotivo(h.Termination, chess, esito),
    apertura: leggiApertura(h),
    eco: h.ECO && h.ECO !== '?' ? h.ECO : undefined,
    semimosse,
    orologio: orologio.length === semimosse ? orologio : undefined,
    link,
    importata: opzioni.ora ?? Date.now(),
    analizzata: 0,
  }
}
