import { leggiBestmove, leggiInfo, type Linea } from './uci'

export interface Valutazione {
  profondita: number
  linee: Linea[] // ordinate: la prima è la migliore
}

export interface OpzioniRicerca {
  profondita?: number
  tempo?: number // millisecondi (go movetime)
  multipv?: number
  livello?: number // Skill Level 0-20, per giocare contro il motore
  onInfo?: (v: Valutazione) => void
}

export interface EsitoRicerca {
  valutazione: Valutazione
  mossa: string | null
  interrotta: boolean
}

interface Lavoro {
  fen: string
  turno: 'w' | 'b'
  opzioni: OpzioniRicerca
  linee: Linea[]
  profondita: number
  risolvi: (e: EsitoRicerca) => void
  sostituito: boolean
}

/** Indirizzo del motore, rispettando la cartella di pubblicazione (GitHub Pages o Firebase). */
export const URL_MOTORE = `${import.meta.env.BASE_URL}engine/stockfish.js`

/**
 * Stockfish in un Web Worker, così l'interfaccia resta fluida.
 * Una ricerca alla volta: se ne arriva una nuova mentre l'altra è in corso, la vecchia
 * viene fermata e risolta come "interrotta" (utile quando si scorrono le mosse velocemente).
 */
export class Motore {
  private worker: Worker
  private pronto: Promise<void>
  private corrente: Lavoro | null = null
  private prossimo: Lavoro | null = null
  private multipvAttuale = 0
  private livelloAttuale = 20
  private chiuso = false

  constructor(url = URL_MOTORE) {
    this.worker = new Worker(url)
    this.pronto = new Promise((ok, ko) => {
      const timer = setTimeout(() => ko(new Error('Il motore non si è avviato.')), 30000)
      const attesa = (e: MessageEvent) => {
        if (String(e.data).startsWith('readyok')) {
          clearTimeout(timer)
          this.worker.removeEventListener('message', attesa)
          ok()
        }
      }
      this.worker.addEventListener('message', attesa)
      this.worker.addEventListener('error', () => ko(new Error('Il motore non si è avviato.')))
    })
    this.worker.addEventListener('message', (e) => this.ricevi(String(e.data)))
    this.invia('uci')
    this.invia('setoption name Hash value 32')
    this.invia('isready')
  }

  private invia(cmd: string) {
    this.worker.postMessage(cmd)
  }

  async attendiPronto() {
    await this.pronto
  }

  /** Analizza una posizione. Risolve quando Stockfish risponde con bestmove. */
  async cerca(fen: string, opzioni: OpzioniRicerca = {}): Promise<EsitoRicerca> {
    await this.pronto
    if (this.chiuso) return { valutazione: { profondita: 0, linee: [] }, mossa: null, interrotta: true }
    return new Promise((risolvi) => {
      const lavoro: Lavoro = { fen, turno: fen.split(' ')[1] === 'b' ? 'b' : 'w', opzioni, linee: [], profondita: 0, risolvi, sostituito: false }
      if (this.corrente) {
        // C'è già una ricerca: la fermo e metto in attesa solo l'ultima richiesta
        if (this.prossimo) this.prossimo.risolvi({ valutazione: { profondita: 0, linee: [] }, mossa: null, interrotta: true })
        this.prossimo = lavoro
        this.corrente.sostituito = true
        this.invia('stop')
      } else this.avvia(lavoro)
    })
  }

  /** Ferma la ricerca in corso (che si risolve con quanto trovato finora). */
  ferma() {
    if (this.prossimo) {
      this.prossimo.risolvi({ valutazione: { profondita: 0, linee: [] }, mossa: null, interrotta: true })
      this.prossimo = null
    }
    if (this.corrente) {
      this.corrente.sostituito = true
      this.invia('stop')
    }
  }

  chiudi() {
    this.chiuso = true
    this.ferma()
    this.worker.terminate()
  }

  private avvia(l: Lavoro) {
    this.corrente = l
    const multipv = l.opzioni.multipv ?? 1
    const livello = l.opzioni.livello ?? 20
    if (multipv !== this.multipvAttuale) {
      this.invia(`setoption name MultiPV value ${multipv}`)
      this.multipvAttuale = multipv
    }
    if (livello !== this.livelloAttuale) {
      this.invia(`setoption name Skill Level value ${livello}`)
      this.livelloAttuale = livello
    }
    this.invia(`position fen ${l.fen}`)
    if (l.opzioni.tempo && !l.opzioni.profondita) this.invia(`go movetime ${l.opzioni.tempo}`)
    else this.invia(`go depth ${l.opzioni.profondita ?? 15}${l.opzioni.tempo ? ` movetime ${l.opzioni.tempo}` : ''}`)
  }

  private ricevi(riga: string) {
    const l = this.corrente
    if (!l) return
    const info = leggiInfo(riga, l.turno)
    if (info) {
      // Una nuova profondità ricomincia le linee
      if (info.profondita > l.profondita && info.multipv === 1) {
        l.profondita = info.profondita
      }
      l.linee[info.multipv - 1] = info.linea
      if (info.multipv === (l.opzioni.multipv ?? 1) || l.linee.length >= (l.opzioni.multipv ?? 1)) {
        l.opzioni.onInfo?.({ profondita: l.profondita, linee: [...l.linee] })
      }
      return
    }
    const mossa = leggiBestmove(riga)
    if (mossa === null) return
    this.corrente = null
    l.risolvi({
      valutazione: { profondita: l.profondita, linee: l.linee.filter(Boolean) },
      mossa: mossa === '(none)' ? null : mossa,
      interrotta: l.sostituito,
    })
    const p = this.prossimo
    this.prossimo = null
    if (p) this.avvia(p)
  }
}
