import Dexie, { type EntityTable } from 'dexie'

/**
 * Schema del database locale (IndexedDB). Le tabelle delle fasi successive sono già previste
 * qui, così non serviranno migrazioni per aggiungerle.
 */
export type Cadenza = 'bullet' | 'blitz' | 'rapid' | 'daily'
export type Fase = 'apertura' | 'mediogioco' | 'finale'

export interface Partita {
  id: string // URL della partita su Chess.com o ID generato per i PGN incollati: evita i doppioni
  fonte: 'chesscom' | 'lichess' | 'pgn'
  pgn: string
  data: number // timestamp di fine partita
  cadenza: Cadenza
  valutata: boolean
  colore: 'w' | 'b' | null
  avversario: string
  eloMio?: number
  eloAvversario?: number
  risultato: 'vinta' | 'persa' | 'patta' | 'sconosciuto'
  apertura?: string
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
