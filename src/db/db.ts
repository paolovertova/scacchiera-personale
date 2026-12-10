import type { Tema } from '../lib/spiegazioni/spiega'
import Dexie, { type EntityTable } from 'dexie'

/**
 * Schema del database locale (IndexedDB). Le tabelle delle fasi successive sono già previste
 * qui, così non serviranno migrazioni per aggiungerle.
 */
export type Cadenza = 'bullet' | 'blitz' | 'rapid' | 'daily'
export type Fase = 'apertura' | 'mediogioco' | 'finale'

export type Risultato = 'vinta' | 'persa' | 'patta' | 'sconosciuto'

export interface Partita {
  aggiornato?: number // ultima modifica (per la sincronizzazione)
  id: string // URL della partita (Chess.com/Lichess) o "pgn:<hash>" per i PGN senza link: evita i doppioni
  fonte: 'chesscom' | 'lichess' | 'pgn' | 'motore'
  pgn: string
  data: number // timestamp di fine partita (ms)
  cadenza: Cadenza
  tempoBase?: number // secondi
  incremento?: number // secondi
  valutata: boolean
  colore: 'w' | 'b' | null // con che colore giocavo (null = non riconosciuto)
  bianco: string
  nero: string
  eloBianco?: number
  eloNero?: number
  avversario: string
  eloMio?: number
  eloAvversario?: number
  risultato: Risultato // dal mio punto di vista; senza colore: dal punto di vista del Bianco
  esito: string // risultato PGN: 1-0, 0-1, 1/2-1/2, *
  motivo?: string // come è finita, in italiano: "per abbandono", "scacco matto"…
  apertura?: string
  eco?: string
  semimosse: number
  orologio?: number[] // secondi rimasti dopo ogni semimossa ([%clk])
  link?: string
  importata: number // quando è stata salvata
  analizzata: 0 | 1 // numero e non booleano: IndexedDB non indicizza i booleani
  /** Sintesi dell'analisi per la lista (del mio colore, o del Bianco se non lo so). */
  sintesi?: { precisione: number; imprecisioni: number; errori: number; gravi: number; perse: number }
}

export type Classe = 'bril' | 'great' | 'best' | 'exc' | 'good' | 'inac' | 'mist' | 'miss' | 'blun'

/** Valutazione di Stockfish di una posizione (dal punto di vista del Bianco). */
export interface ValutazionePosizione {
  cp: number | null // centipedoni; ±10000 = scacco matto già sulla scacchiera
  mate: number | null // matto in N (positivo = matta il Bianco)
  migliore: string | null // mossa migliore in UCI (null a partita finita)
  linea: string[] // variante principale in UCI
  seconda?: { cp: number | null; mate: number | null; mossa: string }
}

export interface Analisi {
  aggiornato?: number // ultima modifica (per la sincronizzazione)
  partitaId: string
  profondita: number
  posizioni: ValutazionePosizione[] // una per posizione: iniziale + dopo ogni semimossa
  precisione: { w: number; b: number }
  conteggi: { w: Partial<Record<Classe, number>>; b: Partial<Record<Classe, number>> }
  temi?: Record<number, Tema[]> // temi tattici degli errori, per semimossa (Fase 4)
  puzzleGenerati?: boolean // i puzzle di questa partita sono già stati creati (Fase 5)
  creata: number
}

export interface Puzzle {
  aggiornato?: number // ultima modifica (per la sincronizzazione)
  id: string
  partitaId: string
  semimossa: number
  fen: string
  soluzione: string[] // UCI, alternando mia mossa e risposta dell'avversario
  temi: string[]
  fase: Fase
  mossaGiocata?: string // l'errore commesso nella partita (UCI)
  classe?: Classe
  attesa?: { cp: number | null; mate: number | null } // valutazione con la soluzione, per accettare alternative
  creato?: number
  tentativi?: number
  risolti?: number
  ultimoTentativo?: number
  // ripetizione spaziata (SM-2)
  facilita: number
  intervallo: number
  ripetizioni: number
  scadenza: number
}

export interface RipassoApertura {
  aggiornato?: number // ultima modifica (per la sincronizzazione)
  id: string // es. "carokann:0"
  facilita: number
  intervallo: number
  ripetizioni: number
  scadenza: number
}

export interface Meta {
  aggiornato?: number // ultima modifica (per la sincronizzazione)
  chiave: string
  valore: unknown
}

/** Record eliminato, ricordato per propagare l'eliminazione agli altri dispositivi (Fase 8). */
export interface Eliminato {
  chiave: string // "tabella:id"
  tabella: TabellaSincronizzata
  id: string
  aggiornato: number
}

/** Tabelle copiate nel backup e sincronizzate tra dispositivi. */
export const TABELLE = ['partite', 'analisi', 'puzzle', 'ripassiAperture', 'meta'] as const
export type TabellaSincronizzata = (typeof TABELLE)[number]

/** Chiavi di `meta` che restano su questo dispositivo (stato della sincronizzazione). */
export const metaLocale = (chiave: string) => chiave.startsWith('cloud:')

/** Durante la sincronizzazione le scritture arrivano da un altro dispositivo: niente nuovi timestamp. */
export const statoSincronizzazione = { inCorso: false }

export class DatabaseScacchiera extends Dexie {
  partite!: EntityTable<Partita, 'id'>
  analisi!: EntityTable<Analisi, 'partitaId'>
  puzzle!: EntityTable<Puzzle, 'id'>
  ripassiAperture!: EntityTable<RipassoApertura, 'id'>
  meta!: EntityTable<Meta, 'chiave'>
  eliminati!: EntityTable<Eliminato, 'chiave'>

  constructor(nome = 'scacchiera-personale') {
    super(nome)
    this.version(1).stores({
      partite: '&id, data, cadenza, apertura, analizzata, fonte',
      analisi: '&partitaId',
      puzzle: '&id, partitaId, *temi, fase, scadenza',
      ripassiAperture: '&id, scadenza',
      meta: '&chiave',
    })
    this.version(2).stores({ eliminati: '&chiave, aggiornato' })
    // Una volta sola: rimette la data di modifica ai dati che l'avevano persa (vedi l'hook «updating» qui sotto),
    // così la sincronizzazione li invia invece di sovrascriverli con la copia vecchia del cloud
    this.version(3)
      .stores({})
      .upgrade(async (tx) => {
        const ora = Date.now()
        for (const nome of TABELLE)
          await tx
            .table(nome)
            .filter((o: { aggiornato?: number; chiave?: string }) => !o.aggiornato && !(nome === 'meta' && metaLocale(String(o.chiave))))
            .modify((o: { aggiornato?: number }) => {
              o.aggiornato = ora
            })
      })

    // Ogni modifica locale riceve un timestamp "aggiornato": serve a sapere cosa sincronizzare
    for (const nomeTabella of TABELLE) {
      const t = this.table(nomeTabella)
      const locale = (obj: unknown) => nomeTabella === 'meta' && metaLocale((obj as Meta).chiave)
      t.hook('creating', (_pk, obj: { aggiornato?: number }) => {
        if (statoSincronizzazione.inCorso || locale(obj)) return
        obj.aggiornato = Date.now()
      })
      t.hook('updating', (mods, _pk, obj) => {
        // put() di un oggetto senza «aggiornato» lo toglie (mods.aggiornato = undefined): va rimesso,
        // sennò la sincronizzazione crede vecchia la copia locale e la sovrascrive con quella del cloud
        if (statoSincronizzazione.inCorso || locale(obj) || (mods as { aggiornato?: number }).aggiornato !== undefined) return undefined
        return { aggiornato: Date.now() }
      })
      t.hook('deleting', (pk) => {
        if (statoSincronizzazione.inCorso || (nomeTabella === 'meta' && metaLocale(String(pk)))) return
        const id = String(pk)
        // dentro la stessa transazione se include "eliminati", altrimenti subito dopo
        const record = { chiave: `${nomeTabella}:${id}`, tabella: nomeTabella, id, aggiornato: Date.now() }
        setTimeout(() => void this.eliminati.put(record).catch(() => undefined), 0)
      })
    }
  }
}

export const db = new DatabaseScacchiera()
