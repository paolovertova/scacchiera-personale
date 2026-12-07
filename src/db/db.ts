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
  id: string // es. "carokann:0"
  facilita: number
  intervallo: number
  ripetizioni: number
  scadenza: number
}

export interface Meta {
  chiave: string
  valore: unknown
}

export class DatabaseScacchiera extends Dexie {
  partite!: EntityTable<Partita, 'id'>
  analisi!: EntityTable<Analisi, 'partitaId'>
  puzzle!: EntityTable<Puzzle, 'id'>
  ripassiAperture!: EntityTable<RipassoApertura, 'id'>
  meta!: EntityTable<Meta, 'chiave'>

  constructor(nome = 'scacchiera-personale') {
    super(nome)
    this.version(1).stores({
      partite: '&id, data, cadenza, apertura, analizzata, fonte',
      analisi: '&partitaId',
      puzzle: '&id, partitaId, *temi, fase, scadenza',
      ripassiAperture: '&id, scadenza',
      meta: '&chiave',
    })
  }
}

export const db = new DatabaseScacchiera()
