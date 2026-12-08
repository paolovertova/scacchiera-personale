import { db, type Cadenza, type Partita } from '../../db/db'
import { analizzaPgn, ErroreImport, risultatoPerMe } from './pgn'
import { salvaNuove } from './salva'

/** Partita come la restituisce l'API pubblica di Chess.com (solo i campi che usiamo). */
export interface PartitaChessCom {
  url: string
  pgn?: string
  end_time: number
  rated: boolean
  time_class: string
  time_control: string
  rules: string
  white: { username: string; rating: number; result: string }
  black: { username: string; rating: number; result: string }
}

const API = 'https://api.chess.com/pub/player'
const CADENZE: Record<string, Cadenza> = { bullet: 'bullet', blitz: 'blitz', rapid: 'rapid', daily: 'daily' }

/** Converte una partita dell'API. Restituisce null per varianti (Chess960…) o partite senza PGN. */
export function partitaDaChessCom(g: PartitaChessCom, username: string, ora = Date.now()): Partita | null {
  if (g.rules !== 'chess' || !g.pgn) return null
  let p: Partita
  try {
    p = analizzaPgn(g.pgn, { username, fonte: 'chesscom', ora })
  } catch {
    return null
  }
  const io = username.toLowerCase()
  const colore = g.white.username.toLowerCase() === io ? 'w' : g.black.username.toLowerCase() === io ? 'b' : p.colore
  const eloBianco = g.white.rating
  const eloNero = g.black.rating
  return {
    ...p,
    id: g.url,
    link: g.url,
    data: g.end_time * 1000,
    valutata: g.rated,
    cadenza: CADENZE[g.time_class] ?? p.cadenza,
    colore,
    eloBianco,
    eloNero,
    avversario: colore === 'w' ? g.black.username : colore === 'b' ? g.white.username : p.avversario,
    eloMio: colore === 'w' ? eloBianco : colore === 'b' ? eloNero : undefined,
    eloAvversario: colore === 'w' ? eloNero : colore === 'b' ? eloBianco : undefined,
    risultato: risultatoPerMe(p.esito, colore),
  }
}

/** "https://api.chess.com/pub/player/x/games/2024/03" → "2024/03" */
export function meseArchivio(url: string): string {
  const m = url.match(/(\d{4})\/(\d{2})\/?$/)
  return m ? `${m[1]}/${m[2]}` : ''
}

/**
 * Sceglie quali archivi mensili scaricare.
 * - Se c'è già stata una sincronizzazione: dall'ultimo mese scaricato in poi (l'ultimo va riletto, era incompleto).
 * - Altrimenti: gli ultimi `mesi` mesi (null = tutto lo storico).
 */
export function archiviDaScaricare(archivi: string[], ultimo: string | undefined, mesi: number | null, ora: Date): string[] {
  const ordinati = [...archivi].sort((a, b) => meseArchivio(a).localeCompare(meseArchivio(b)))
  if (ultimo) return ordinati.filter((a) => meseArchivio(a) >= ultimo)
  if (mesi === null) return ordinati
  const inizio = new Date(Date.UTC(ora.getUTCFullYear(), ora.getUTCMonth() - (mesi - 1), 1))
  const soglia = `${inizio.getUTCFullYear()}/${String(inizio.getUTCMonth() + 1).padStart(2, '0')}`
  return ordinati.filter((a) => meseArchivio(a) >= soglia)
}

export interface StatoSync {
  ultimoArchivio?: string
  ultimaSync?: number
  /** La partita più recente che Chess.com ha restituito (ms): serve a capire se Chess.com è in ritardo. */
  ultimaPartita?: number
}

export const chiaveSync = (username: string) => `sync:chesscom:${username.toLowerCase()}`

export async function leggiStatoSync(username: string): Promise<StatoSync | undefined> {
  return (await db.meta.get(chiaveSync(username)))?.valore as StatoSync | undefined
}

type Fetch = typeof fetch
const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function scaricaJson<T>(url: string, fetcher: Fetch, tentativi = 3, mancante?: T): Promise<T> {
  let risposta: Response
  try {
    risposta = await fetcher(url)
  } catch {
    throw new ErroreImport('Chess.com non è raggiungibile. Controlla la connessione e riprova.')
  }
  // Troppe richieste: Chess.com chiede di aspettare un attimo
  if (risposta.status === 429 && tentativi > 0) {
    await attendi(1500)
    return scaricaJson(url, fetcher, tentativi - 1, mancante)
  }
  if (risposta.status === 404 && mancante !== undefined) return mancante
  if (risposta.status === 404) throw new ErroreImport('Utente non trovato su Chess.com. Controlla lo username nelle impostazioni.')
  if (!risposta.ok) throw new ErroreImport(`Chess.com ha risposto con un errore (${risposta.status}). Riprova più tardi.`)
  return (await risposta.json()) as T
}

export interface ProgressoSync {
  fatti: number
  totali: number
  nuove: number
  mese?: string
}

/**
 * Sincronizzazione incrementale: scarica gli archivi mensili uno alla volta (Chess.com
 * sconsiglia le richieste in parallelo), salva solo le partite nuove e ricorda dove è arrivata.
 */
export async function sincronizzaChessCom({
  username,
  mesi = 3,
  onProgresso,
  // no-cache: Safari altrimenti può ridare l'elenco o il mese salvati in memoria, senza le partite nuove
  fetcher = (u) => fetch(u, { cache: 'no-cache' }),
  ora = new Date(),
}: {
  username: string
  mesi?: number | null
  onProgresso?: (p: ProgressoSync) => void
  fetcher?: Fetch
  ora?: Date
}): Promise<{ nuove: number; archivi: number; saltate: number }> {
  const utente = username.trim().toLowerCase()
  if (!utente) throw new ErroreImport('Inserisci il tuo username di Chess.com nelle impostazioni.')
  const { archives } = await scaricaJson<{ archives: string[] }>(`${API}/${encodeURIComponent(utente)}/games/archives`, fetcher)
  const stato = await leggiStatoSync(utente)
  const daScaricare = archiviDaScaricare(archives ?? [], stato?.ultimoArchivio, mesi, ora)
  // Il mese in corso a volte manca ancora dall'elenco di Chess.com: lo chiediamo comunque
  const meseCorrente = `${ora.getUTCFullYear()}/${String(ora.getUTCMonth() + 1).padStart(2, '0')}`
  const urlCorrente = `${API}/${encodeURIComponent(utente)}/games/${meseCorrente}`
  const extra = (archives ?? []).length > 0 && !daScaricare.some((a) => meseArchivio(a) === meseCorrente)
  if (extra) daScaricare.push(urlCorrente)

  let nuove = 0
  let saltate = 0
  let ultimaPartita = stato?.ultimaPartita ?? 0
  onProgresso?.({ fatti: 0, totali: daScaricare.length, nuove })
  for (let i = 0; i < daScaricare.length; i++) {
    const url = daScaricare[i]
    const { games } = await scaricaJson<{ games: PartitaChessCom[] }>(url, fetcher, 3, extra && url === urlCorrente ? { games: [] } : undefined)
    const adesso = Date.now()
    const partite: Partita[] = []
    for (const g of games ?? []) {
      if (g.end_time) ultimaPartita = Math.max(ultimaPartita, g.end_time * 1000)
      const p = partitaDaChessCom(g, utente, adesso)
      if (p) partite.push(p)
      else saltate++
    }
    nuove += await salvaNuove(partite)
    if (games?.length || !(extra && url === urlCorrente))
      await db.meta.put({ chiave: chiaveSync(utente), valore: { ultimoArchivio: meseArchivio(url), ultimaSync: Date.now(), ultimaPartita: ultimaPartita || undefined } satisfies StatoSync })
    onProgresso?.({ fatti: i + 1, totali: daScaricare.length, nuove, mese: meseArchivio(url) })
  }
  if (daScaricare.length === 0 || extra) {
    const attuale = (await leggiStatoSync(utente)) ?? stato
    await db.meta.put({ chiave: chiaveSync(utente), valore: { ...attuale, ultimaSync: Date.now(), ultimaPartita: ultimaPartita || undefined } })
  }
  return { nuove, archivi: daScaricare.length, saltate }
}
