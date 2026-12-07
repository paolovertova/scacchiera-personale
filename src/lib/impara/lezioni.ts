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
  /** Temi dei puzzle di Lichess per gli esercizi (pacchetti in public/puzzle). */
  pacchetti: string[]
  /** Tattica, matti o finali: decide in che sezione compare. */
  gruppo: 'tattica' | 'matti' | 'finali'
  /** Esempio animato; se manca si usa il puzzle più facile del pacchetto. */
  esempio?: { fen: string; mosse: [string, string][]; frecce: [string, string][] }
  esercizi: EsercizioLezione[]
}

const E = esercizi as Record<string, EsercizioLezione[]>


/** Lezioni con i soli esercizi di Lichess: l'esempio è il puzzle più facile del pacchetto. */
const nuova = (id: string, gruppo: Lezione['gruppo'], titolo: string, pacchetti: string[], testo: string, temi: Tema[] = [], esempio?: Lezione['esempio']): Lezione => ({
  id,
  gruppo,
  titolo,
  pacchetti,
  testo,
  temi,
  esempio,
  esercizi: [],
})

const NUOVE: Lezione[] = [
  nuova(
    'scacco-doppio',
    'tattica',
    'Scacco doppio',
    ['doubleCheck'],
    'Due pezzi danno scacco nello stesso momento: uno si muove e scopre l’altro. Contro uno scacco doppio non si può parare né catturare: il re deve per forza muoversi. È l’arma più forte degli attacchi di scoperta.',
    ['scoperta'],
    { fen: '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1', mosse: [['e2', 'b5'], ['e8', 'f7']], frecce: [['b5', 'e8'], ['e1', 'e8']] },
  ),
  nuova(
    'intrappolato',
    'tattica',
    'Pezzo intrappolato',
    ['trappedPiece'],
    'Un pezzo senza case di fuga si può catturare anche se adesso non è attaccato: prima gli togli le uscite, poi lo vai a prendere. Succede spesso agli alfieri che prendono un pedone in a2/h2 e alle donne che vanno a caccia di pedoni.',
    ['pezzoInPresa'],
    { fen: '4k3/8/8/8/8/8/bPP5/2K5 w - - 0 1', mosse: [['b2', 'b3'], ['e8', 'd7'], ['c1', 'b2'], ['d7', 'c6'], ['b2', 'a2']], frecce: [] },
  ),
  nuova(
    'difensore',
    'tattica',
    'Elimina il difensore',
    ['capturingDefender'],
    'Se un pezzo avversario è difeso da un solo pezzo, cattura (o scambia) il difensore: il pezzo che proteggeva resta scoperto. Conta sempre attaccanti e difensori.',
    ['catturaMancata'],
    { fen: '6k1/5ppp/5n2/3r2B1/8/8/5PPP/3R2K1 w - - 0 1', mosse: [['g5', 'f6'], ['g7', 'f6'], ['d1', 'd5']], frecce: [['f6', 'd5']] },
  ),
  nuova(
    'raggi-x',
    'tattica',
    'Attacco ai raggi X',
    ['xRayAttack'],
    'Un pezzo agisce “attraverso” un altro pezzo sulla stessa linea: quando quello si toglie o viene catturato, la linea si apre. Capita spesso con torri e donna sulla stessa colonna.',
  ),
  nuova(
    'interferenza',
    'tattica',
    'Interferenza',
    ['interference'],
    'Metti un pezzo in mezzo tra un pezzo avversario e ciò che difende: la linea si interrompe e la difesa sparisce. Spesso il pezzo che si mette in mezzo si può catturare, ma chi lo cattura lascia un’altra cosa indifesa.',
  ),
  nuova(
    'sgombero',
    'tattica',
    'Sgombero',
    ['clearance'],
    'A volte un tuo pezzo è d’intralcio: occupa la casa o la linea che servirebbe a un altro. Lo sposti con tempo (scacco, cattura o minaccia) e liberi la strada all’attacco vero.',
  ),
  nuova(
    'intermedia',
    'tattica',
    'Mossa intermedia',
    ['intermezzo'],
    'Prima di riprendere il pezzo che l’avversario ha appena catturato, chiediti se c’è una mossa più forte: uno scacco o una minaccia che lui deve parare. Dopo, la ripresa arriva comunque, ma tu hai guadagnato qualcosa.',
  ),
  nuova(
    'tranquilla',
    'tattica',
    'Mossa tranquilla',
    ['quietMove'],
    'Non tutte le mosse vincenti sono scacchi o catture: a volte una mossa calma crea una minaccia impossibile da parare. Sono le più difficili da vedere perché il cervello cerca solo le mosse forzanti.',
  ),
  nuova(
    'sacrificio',
    'tattica',
    'Sacrificio',
    ['sacrifice'],
    'Dai materiale per ottenere qualcosa di più grande: un matto, più materiale subito dopo, un attacco decisivo. Prima di sacrificare calcola le risposte forzate dell’avversario fino alla fine.',
  ),
  nuova(
    'difesa',
    'tattica',
    'La mossa di difesa',
    ['defensiveMove'],
    'Qui devi trovare la mossa che salva la posizione: parare una minaccia, togliere un pezzo dalla presa o creare un contrattacco. Prima di attaccare, guarda sempre cosa minaccia l’avversario.',
    ['pezzoInPresa'],
  ),
  nuova(
    're-esposto',
    'matti',
    'Attacco al re esposto',
    ['exposedKing', 'kingsideAttack'],
    'Un re senza pedoni davanti o rimasto al centro è un bersaglio: apri le linee, porta più pezzi possibile vicino al re e cerca gli scacchi che lo spingono fuori.',
    ['matto', 'mattoMancato'],
  ),
  nuova(
    'affogato',
    'matti',
    'Matto affogato',
    ['smotheredMate'],
    'Il re è circondato dai suoi pezzi e un cavallo dà scacco: nessuna fuga, nessuna difesa. Lo schema classico è con la donna che si sacrifica in g8 e il cavallo che dà matto in f7.',
    ['matto', 'mattoMancato'],
    { fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', mosse: [['g5', 'f7']], frecce: [] },
  ),
  nuova(
    'pedone-avanzato',
    'finali',
    'Pedoni che vanno a donna',
    ['advancedPawn', 'promotion'],
    'Un pedone vicino alla promozione vale quasi un pezzo: spingilo con l’aiuto dei pezzi, e se l’avversario lo blocca cerca la deviazione o il sacrificio che gli apre la strada.',
    ['promozione', 'promozioneMancata'],
  ),
  nuova(
    'zugzwang',
    'finali',
    'Zugzwang',
    ['zugzwang'],
    'L’avversario sarebbe a posto se potesse “passare”, ma deve muovere e ogni mossa peggiora la sua posizione. Nei finali di re e pedoni è l’arma principale: a volte la mossa migliore è aspettare.',
  ),
  nuova(
    'finali-torre',
    'finali',
    'Finali di torre',
    ['rookEndgame'],
    'I finali più comuni di tutti. Regole d’oro: torre attiva (meglio dietro ai pedoni passati), re attivo, e se sei in difesa tieni la torre lontana a dare scacchi.',
  ),
  nuova(
    'finali-donna',
    'finali',
    'Finali di donna',
    ['queenEndgame'],
    'Con le donne in campo gli scacchi perpetui sono dappertutto: tieni il re al riparo e centralizza la donna prima di spingere i pedoni.',
  ),
  nuova(
    'finali-minori',
    'finali',
    'Finali di alfiere e cavallo',
    ['bishopEndgame', 'knightEndgame'],
    'Alfieri e cavalli nel finale: l’alfiere ama le posizioni aperte e i pedoni sui due lati, il cavallo le posizioni chiuse e i pedoni su un lato solo. Il re va sempre portato verso i pedoni.',
  ),
]

export const LEZIONI: Lezione[] = [
  {
    id: 'presa',
    gruppo: 'tattica',
    titolo: 'Pezzi in presa',
    temi: ['pezzoInPresa', 'catturaMancata', 'perditaMateriale'],
    pacchetti: ['hangingPiece'],
    esempio: { fen: '4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', mosse: [['d1', 'd5']], frecce: [] },
    testo:
      'Prima di ogni mossa chiediti: quali pezzi miei sono attaccati, e quali sono difesi? Un pezzo attaccato più volte di quante è difeso, o attaccato da un pezzo di valore minore, è in pericolo. Vale anche al contrario: controlla sempre se l’avversario ha lasciato qualcosa di libero.',
    esercizi: E.presa,
  },
  {
    id: 'forchetta',
    gruppo: 'tattica',
    titolo: 'Forchetta',
    temi: ['forchetta', 'forchettaMancata'],
    pacchetti: ['fork'],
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
    gruppo: 'tattica',
    titolo: 'Inchiodatura',
    temi: ['inchiodatura'],
    pacchetti: ['pin'],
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
    gruppo: 'tattica',
    titolo: 'Infilata',
    temi: ['infilata'],
    pacchetti: ['skewer'],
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
    gruppo: 'tattica',
    titolo: 'Attacco di scoperta',
    temi: ['scoperta'],
    pacchetti: ['discoveredAttack'],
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
    gruppo: 'matti',
    titolo: 'Matto sulla traversa',
    temi: ['primaTraversa'],
    pacchetti: ['backRankMate'],
    esempio: { fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', mosse: [['d1', 'd8']], frecce: [] },
    testo:
      'Se il tuo re ha arroccato e i pedoni davanti sono ancora fermi, non ha case di fuga. Una torre o una donna sull’ultima traversa danno matto. Rimedio: una “luft”, cioè spingi h3 (o h6) quando hai tempo.',
    esercizi: E.ottava,
  },
  {
    id: 'deviazione',
    gruppo: 'tattica',
    titolo: 'Deviazione',
    temi: ['tatticaMancata'],
    pacchetti: ['deflection'],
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
    gruppo: 'tattica',
    titolo: 'Adescamento',
    temi: ['tatticaMancata'],
    pacchetti: ['attraction'],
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
    gruppo: 'matti',
    titolo: 'Matto in 1, 2 e 3',
    temi: ['matto', 'mattoMancato'],
    pacchetti: ['mateIn1', 'mateIn2', 'mateIn3'],
    esempio: { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', mosse: [['h5', 'f7']], frecce: [] },
    testo:
      'Cerca sempre prima le mosse forzanti: scacchi, catture e minacce. Alcuni schemi di matto tornano sempre: il matto del corridoio, il matto affogato del cavallo, il matto di Anastasia, il matto con donna e alfiere su h7. Riconoscerli ti fa vedere l’attacco con mosse di anticipo.',
    esercizi: E.matti,
  },
  {
    id: 'finali',
    gruppo: 'finali',
    titolo: 'Finali di re e pedoni',
    temi: ['promozione', 'promozioneMancata'],
    pacchetti: ['pawnEndgame'],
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
  ...NUOVE,
]
