import type { Tema } from '../spiegazioni/spiega'
import esercizi from './esercizi.json'

export interface EsercizioLezione {
  id: string
  fen: string
  soluzione: string[] // UCI
  attesa: { cp: number | null; mate: number | null }
  ultima?: string // mossa dell'avversario che ha portato alla posizione (UCI)
}

export interface Lezione {
  id: string
  titolo: string
  testo: string
  /** Temi dei miei errori che rientrano nella lezione (per gli esercizi dalle mie partite). */
  temi: Tema[]
  /** Tema dei puzzle di Lichess per gli esercizi in più. */
  lichess: string
  esempio: { fen: string; mosse: [string, string][]; frecce: [string, string][] }
  esercizi: EsercizioLezione[]
}

const E = esercizi as Record<string, EsercizioLezione[]>

export const LEZIONI: Lezione[] = [
  {
    id: 'presa',
    titolo: 'Pezzi in presa',
    temi: ['pezzoInPresa', 'catturaMancata', 'perditaMateriale'],
    lichess: 'hangingPiece',
    esempio: { fen: '4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', mosse: [['d1', 'd5']], frecce: [] },
    testo:
      'Prima di ogni mossa chiediti: quali pezzi miei sono attaccati, e quali sono difesi? Un pezzo attaccato più volte di quante è difeso, o attaccato da un pezzo di valore minore, è in pericolo. Vale anche al contrario: controlla sempre se l’avversario ha lasciato qualcosa di libero.',
    esercizi: E.presa,
  },
  {
    id: 'forchetta',
    titolo: 'Forchetta',
    temi: ['forchetta', 'forchettaMancata'],
    lichess: 'fork',
    esempio: {
      fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
      mosse: [
        ['d5', 'c7'],
        ['e8', 'e7'],
        ['c7', 'a8'],
      ],
      frecce: [
        ['c7', 'e8'],
        ['c7', 'a8'],
      ],
    },
    testo:
      'Una forchetta è un attacco doppio: un solo pezzo minaccia due bersagli insieme. L’avversario può salvarne uno solo. Il cavallo è il re delle forchette perché salta e attacca case che gli altri pezzi non vedono; cerca le case da cui tocca re e torre o re e donna.',
    esercizi: E.forchetta,
  },
  {
    id: 'inchiodatura',
    titolo: 'Inchiodatura',
    temi: ['inchiodatura'],
    lichess: 'pin',
    esempio: {
      fen: '4k3/8/2n5/8/3P4/8/8/4KB2 w - - 0 1',
      mosse: [
        ['f1', 'b5'],
        ['e8', 'd7'],
        ['d4', 'd5'],
      ],
      frecce: [['b5', 'e8']],
    },
    testo:
      'Un pezzo è inchiodato quando non può muoversi senza scoprire un pezzo più importante dietro di sé. Se dietro c’è il re, non può muoversi affatto. Un pezzo inchiodato è un bersaglio: attaccalo di nuovo, magari con un pedone.',
    esercizi: E.inchiodatura,
  },
  {
    id: 'infilata',
    titolo: 'Infilata',
    temi: ['infilata'],
    lichess: 'skewer',
    esempio: {
      fen: 'q3k3/8/8/8/8/8/8/4K2R w - - 0 1',
      mosse: [
        ['h1', 'h8'],
        ['e8', 'd7'],
        ['h8', 'a8'],
      ],
      frecce: [['h8', 'a8']],
    },
    testo:
      'L’infilata è l’inchiodatura al contrario: attacchi il pezzo più importante, che deve spostarsi, e catturi quello che stava dietro. Funziona con torri, alfieri e donna lungo linee e diagonali.',
    esercizi: E.infilata,
  },
  {
    id: 'scoperta',
    titolo: 'Attacco di scoperta',
    temi: ['scoperta'],
    lichess: 'discoveredAttack',
    esempio: {
      fen: '4k3/8/8/8/4q3/8/4B3/4R1K1 w - - 0 1',
      mosse: [
        ['e2', 'b5'],
        ['e8', 'f8'],
        ['e1', 'e4'],
      ],
      frecce: [['e1', 'e4']],
    },
    testo:
      'Muovi un pezzo e ne liberi un altro che stava dietro: due minacce in una mossa. Se il pezzo che si sposta dà anche scacco, è uno scacco di scoperta e l’avversario quasi sempre perde materiale.',
    esercizi: E.scoperta,
  },
  {
    id: 'ottava',
    titolo: 'Matto sulla traversa',
    temi: ['primaTraversa'],
    lichess: 'backRankMate',
    esempio: { fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', mosse: [['d1', 'd8']], frecce: [] },
    testo:
      'Se il tuo re ha arroccato e i pedoni davanti sono ancora fermi, non ha case di fuga. Una torre o una donna sull’ultima traversa danno matto. Rimedio: una “luft”, cioè spingi h3 (o h6) quando hai tempo.',
    esercizi: E.ottava,
  },
  {
    id: 'deviazione',
    titolo: 'Deviazione',
    temi: ['tatticaMancata'],
    lichess: 'deflection',
    esempio: {
      fen: '2r3k1/3q1ppp/8/8/8/8/2Q2PPP/2R3K1 w - - 0 1',
      mosse: [
        ['c2', 'c8'],
        ['d7', 'c8'],
        ['c1', 'c8'],
      ],
      frecce: [['c1', 'c8']],
    },
    testo:
      'Un pezzo avversario sta facendo un lavoro importante (difende una casa o un altro pezzo). Lo costringi ad andarsene, di solito con una cattura o uno scacco, e il compito resta scoperto.',
    esercizi: E.deviazione,
  },
  {
    id: 'adescamento',
    titolo: 'Adescamento',
    temi: ['tatticaMancata'],
    lichess: 'attraction',
    esempio: {
      fen: '3q1bk1/6p1/8/4N3/8/7R/5PP1/6K1 w - - 0 1',
      mosse: [
        ['h3', 'h8'],
        ['g8', 'h8'],
        ['e5', 'f7'],
      ],
      frecce: [
        ['f7', 'h8'],
        ['f7', 'd8'],
      ],
    },
    testo:
      'Attiri un pezzo avversario, spesso il re, su una casa dove poi sarà colpito da una forchetta, un’infilata o un matto. Di solito costa un sacrificio, che si ripaga subito dopo.',
    esercizi: E.adescamento,
  },
  {
    id: 'matti',
    titolo: 'Matti tipici',
    temi: ['matto', 'mattoMancato'],
    lichess: 'mateIn2',
    esempio: { fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', mosse: [['g5', 'f7']], frecce: [] },
    testo:
      'Alcuni schemi di matto tornano sempre: il matto del corridoio, il matto affogato del cavallo, il matto di Anastasia, il matto con donna e alfiere su h7. Riconoscerli ti fa vedere l’attacco con mosse di anticipo.',
    esercizi: E.matti,
  },
  {
    id: 'finali',
    titolo: 'Finali di re e pedoni',
    temi: ['promozione', 'promozioneMancata'],
    lichess: 'pawnEndgame',
    esempio: {
      fen: '8/8/8/8/5k2/8/3KP3/8 w - - 0 1',
      mosse: [
        ['d2', 'd3'],
        ['f4', 'e5'],
        ['d3', 'e3'],
        ['e5', 'd5'],
        ['e3', 'f4'],
      ],
      frecce: [],
    },
    testo:
      'Nei finali il re diventa un pezzo d’attacco: portalo al centro e davanti al pedone. Impara l’opposizione (i re uno di fronte all’altro, con una casa in mezzo) e la regola del quadrato per capire se un pedone si può fermare.',
    esercizi: E.finali,
  },
]
