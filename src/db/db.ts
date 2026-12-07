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
  fonte: 'chesscom' | 'lichess' | 'pgn'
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
}

export interface MossaAnalizzata {
  cp: number // valutazione dal punto di vista del Bianco, in centipedoni
  mate: number | null
  migliore: string // UCI
  linea: string[] // UCI
  seconda?: { cp: number; mossa: string }
}

export interface Analisi {
  partitaId: string
  profondita: number
  posizioni: MossaAnalizzata[]
  precisione: { w: number; b: number }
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
