/**
 * Lezioni di teoria: finali da sapere a memoria e idee del mediogioco.
 * Ogni lezione è fatta di passi (posizione, mosse animate, spiegazione) e, quando serve,
 * di una posizione da giocare contro Stockfish per allenarsi.
 */
export interface PassoTeoria {
  titolo: string
  testo: string
  fen: string
  /** Mosse da animare, in UCI (es. "e2e4", "b7b8q"). */
  mosse?: string[]
  frecce?: [string, string][]
}

export interface LezioneTeoria {
  id: string
  gruppo: 'finali' | 'mediogioco'
  titolo: string
  sottotitolo: string
  passi: PassoTeoria[]
  pratica?: { fen: string; testo: string }
}

export const TEORIA: LezioneTeoria[] = [
  {
    id: 'matto-donna',
    gruppo: 'finali',
    titolo: 'Matto con re e donna',
    sottotitolo: 'Il matto più importante: va saputo fare a occhi chiusi',
    passi: [
      {
        titolo: 'La scatola',
        testo:
          'La donna da sola chiude il re avversario in una “scatola”. Mettila a una mossa di cavallo dal re nemico: così gli toglie molte case senza dare scacco. A ogni mossa del re, la donna lo segue restando a salto di cavallo e la scatola si stringe.',
        fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1',
        mosse: ['h1f3', 'e5d4', 'f3e2', 'd4c3', 'e2d1', 'c3b2', 'd1d3', 'b2c1'],
      },
      {
        titolo: 'Quando il re è sul bordo, porta il tuo re',
        testo:
          'Con il re avversario chiuso sul bordo, la donna da sola non può dare matto: smetti di inseguirlo e avvicina il tuo re. La donna resta ferma a fare da muro.',
        fen: '8/8/8/8/8/3Q4/8/2k1K3 w - - 0 1',
        mosse: ['e1e2', 'c1b2', 'e2d2', 'b2a2', 'd2c2'],
      },
      {
        titolo: 'Il matto',
        testo: 'La donna dà scacco sul bordo e il tuo re protegge la donna o copre le case di fuga. Due schemi: donna davanti al re nemico difesa dal tuo re, oppure donna sulla riga del bordo con il tuo re di fronte.',
        fen: '3k4/8/3K4/8/8/8/8/7Q w - - 0 1',
        mosse: ['h1h8'],
      },
      {
        titolo: 'Attenzione allo stallo!',
        testo:
          'L’errore più comune: togliere tutte le case al re senza dare scacco. Qui Dc7 sembra forte, ma il Nero non ha mosse legali e non è sotto scacco: è stallo, cioè patta. Prima di ogni mossa controlla che il re avversario abbia almeno una casa.',
        fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1',
        mosse: ['c1c7'],
      },
    ],
    pratica: { fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', testo: 'Dai matto contro Stockfish: punta a farlo in meno di 10 mosse.' },
  },
  {
    id: 'matto-torre',
    gruppo: 'finali',
    titolo: 'Matto con re e torre',
    sottotitolo: 'Più lento della donna: serve il tuo re',
    passi: [
      {
        titolo: 'La torre taglia il re',
        testo:
          'La torre crea un muro lungo una colonna o una traversa: il re avversario non può attraversarlo. Il tuo re si avvicina e la torre sposta il muro di una riga alla volta.',
        fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1',
        mosse: ['a1a4', 'd5e5', 'e1e2', 'e5d5', 'e2d3'],
        frecce: [['a4', 'h4']],
      },
      {
        titolo: 'L’opposizione e lo scacco',
        testo:
          'Quando i re sono uno di fronte all’altro (con una casa in mezzo) e tocca a te, lo scacco della torre spinge il re avversario indietro di una riga. Se il re nemico scappa di lato, fai una mossa d’attesa con la torre e ritenta.',
        fen: '8/8/8/3k4/R7/3K4/8/8 b - - 0 1',
        mosse: ['d5c5', 'a4a5', 'c5b6', 'a5h5'],
      },
      {
        titolo: 'Il matto',
        testo: 'Re avversario sul bordo, il tuo re davanti a lui (opposizione), scacco della torre lungo il bordo: matto.',
        fen: '4k3/8/4K3/8/8/8/8/7R w - - 0 1',
        mosse: ['h1h8'],
      },
    ],
    pratica: { fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', testo: 'Dai matto con la torre: avvicina il re e usa l’opposizione.' },
  },
  {
    id: 'due-torri',
    gruppo: 'finali',
    titolo: 'Matto con due torri: la scala',
    sottotitolo: 'Il re non serve: le torri si danno il cambio',
    passi: [
      {
        titolo: 'La scala',
        testo:
          'Una torre taglia una traversa, l’altra dà scacco su quella successiva. Poi la prima scavalca e dà scacco ancora più avanti: il re viene spinto riga dopo riga fino al bordo. Tieni le torri lontane dal re avversario, così non può attaccarle.',
        fen: '8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1',
        mosse: ['a2a4', 'e5f5', 'b1b5', 'f5g6', 'a4a6', 'g6g7', 'b5b7', 'g7f8', 'a6a8'],
      },
    ],
    pratica: { fen: '8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1', testo: 'Dai matto con la scala delle due torri.' },
  },
  {
    id: 'quadrato',
    gruppo: 'finali',
    titolo: 'La regola del quadrato',
    sottotitolo: 'Il re prende il pedone? Lo sai senza contare',
    passi: [
      {
        titolo: 'Disegna il quadrato',
        testo:
          'Immagina un quadrato che va dal pedone alla casa di promozione e altrettanto di lato. Se il re avversario è dentro il quadrato (o ci entra con la sua mossa), prende il pedone. Se è fuori, il pedone va a donna da solo.',
        fen: '8/8/5k2/8/1P6/8/8/7K w - - 0 1',
        mosse: ['b4b5', 'f6e6', 'b5b6', 'e6d6', 'b6b7', 'd6c7', 'b7b8q', 'c7b8'],
        frecce: [
          ['b4', 'b8'],
          ['b8', 'f8'],
          ['f8', 'f4'],
          ['f4', 'b4'],
        ],
      },
    ],
  },
  {
    id: 'opposizione',
    gruppo: 'finali',
    titolo: 'Re e pedone contro re: l’opposizione',
    sottotitolo: 'Il finale più comune: vinci o pareggi per una mossa',
    passi: [
      {
        titolo: 'Re davanti al pedone',
        testo:
          'Nel finale di re e pedone il re deve camminare davanti al pedone, non dietro. Il pedone si spinge solo quando il re gli ha aperto la strada.',
        fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1',
        mosse: ['e1d2', 'e8d7', 'd2e3', 'd7e7', 'e3e4', 'e7e6'],
      },
      {
        titolo: 'L’opposizione',
        testo:
          'Due re uno di fronte all’altro con una casa in mezzo: chi NON deve muovere “ha l’opposizione”. Qui tocca al Nero: deve farsi da parte, il re bianco avanza di fianco e il pedone va a donna.',
        fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1',
        mosse: ['e8d8', 'e6f7', 'd8d7', 'e5e6', 'd7d6', 'e6e7', 'd6d7', 'e7e8q'],
      },
      {
        titolo: 'Se l’opposizione ce l’ha il Nero',
        testo:
          'La stessa posizione ma con il Bianco a muovere è patta: il re nero resta davanti al pedone e, quando il pedone arriva in settima, il Bianco deve concedere lo stallo o perdere il pedone. Regola pratica: re sulla sesta traversa davanti al pedone vince sempre (tranne col pedone di torre).',
        fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
      },
      {
        titolo: 'Il pedone di torre',
        testo: 'Con il pedone in colonna a o h, se il re avversario arriva nell’angolo davanti al pedone è sempre patta: il tuo re non riesce a cacciarlo.',
        fen: '7k/8/8/8/8/8/7P/7K w - - 0 1',
      },
    ],
    pratica: { fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', testo: 'Vinci con re e pedone contro re: re davanti, opposizione, poi spingi.' },
  },
  {
    id: 'lucena',
    gruppo: 'finali',
    titolo: 'Finale di torre: la Lucena',
    sottotitolo: 'Come vincere costruendo il “ponte”',
    passi: [
      {
        titolo: 'Il ponte',
        testo:
          'Il tuo re è davanti al pedone in settima, ma le torri nemiche danno scacchi. Prima taglia il re avversario con uno scacco, poi porta la torre in quarta traversa: quando gli scacchi arrivano, la torre si mette in mezzo e fa da “ponte”.',
        fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1',
        mosse: ['c1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1c1', 'c6b5', 'c1b1', 'd4b4'],
      },
    ],
    pratica: { fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', testo: 'Vinci la Lucena contro Stockfish: scacco, torre in quarta, ponte.' },
  },
  {
    id: 'philidor',
    gruppo: 'finali',
    titolo: 'Finale di torre: la difesa Philidor',
    sottotitolo: 'Come pareggiare con una torre in meno… di pedone',
    passi: [
      {
        titolo: 'La torre sulla sesta',
        testo:
          'Il tuo re sta davanti al pedone e la torre controlla la sesta traversa (la terza per il Bianco): il re nemico non può avanzare. Appena il pedone avanza in sesta, la torre va in fondo e dà scacchi da dietro: il re nemico non ha più ripari.',
        fen: '3k4/8/r7/3PK3/8/8/8/7R w - - 0 1',
        mosse: ['d5d6', 'a6a1', 'e5e6', 'a1e1', 'e6d5', 'e1d1'],
        frecce: [['a6', 'h6']],
      },
    ],
  },
  {
    id: 'principi',
    gruppo: 'mediogioco',
    titolo: 'Sviluppo, centro e arrocco',
    sottotitolo: 'Le tre regole che valgono in ogni apertura',
    passi: [
      {
        titolo: 'Le prime mosse',
        testo:
          'Occupa il centro con un pedone, sviluppa cavalli e alfieri verso il centro, arrocca presto. Non muovere due volte lo stesso pezzo e non far uscire la donna troppo presto: ogni mossa deve portare un pezzo nuovo in gioco.',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        mosse: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'],
      },
      {
        titolo: 'Dopo lo sviluppo: collega le torri',
        testo:
          'Quando cavalli e alfieri sono fuori e hai arroccato, muovi la donna di una casa per collegare le torri e portale sulle colonne che si aprono (di solito quelle centrali).',
        fen: 'r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 1',
        mosse: ['c1g5', 'h7h6', 'g5h4', 'd7d6', 'd1d2'],
      },
    ],
  },
  {
    id: 'colonne',
    gruppo: 'mediogioco',
    titolo: 'Torri sulle colonne aperte',
    sottotitolo: 'La torre vuole spazio: colonne aperte e settima traversa',
    passi: [
      {
        titolo: 'Prendi la colonna aperta',
        testo:
          'Una colonna senza pedoni è un’autostrada per le torri. Chi la occupa per primo spesso entra nel campo avversario. Arrivata in settima traversa, la torre attacca i pedoni e chiude il re in fondo.',
        fen: '2r3k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 1',
        mosse: ['d1d7', 'c8c2', 'd7b7'],
        frecce: [['d1', 'd7']],
      },
    ],
  },
  {
    id: 'avamposto',
    gruppo: 'mediogioco',
    titolo: 'L’avamposto per il cavallo',
    sottotitolo: 'Una casa da cui nessun pedone può cacciarti',
    passi: [
      {
        titolo: 'Il cavallo in d5',
        testo:
          'Un avamposto è una casa nel campo avversario, protetta da un tuo pedone, che nessun pedone nemico può più attaccare. Un cavallo lì è fortissimo: attacca tutto e si può eliminare solo cedendo un pezzo. Qui il Nero non ha pedoni in c ed e: d5 è un avamposto perfetto.',
        fen: 'r4rk1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1',
        mosse: ['c3d5'],
        frecce: [
          ['e4', 'd5'],
          ['d5', 'c7'],
          ['d5', 'e7'],
          ['d5', 'f6'],
        ],
      },
    ],
  },
  {
    id: 'alfieri',
    gruppo: 'mediogioco',
    titolo: 'Alfiere buono e alfiere cattivo',
    sottotitolo: 'I pedoni decidono quanto vale un alfiere',
    passi: [
      {
        titolo: 'Dove sono i pedoni?',
        testo:
          'Un alfiere è “cattivo” quando i tuoi pedoni sono fissi su case del suo colore: gli chiudono le diagonali. Qui i pedoni neri sono tutti su case chiare come l’alfiere nero: è cattivo. I pedoni bianchi sono su case scure e l’alfiere bianco, che va sulle chiare, è libero. Metti i pedoni sul colore opposto al tuo alfiere.',
        fen: '6k1/5p2/2b1p1p1/3pP1P1/3P4/8/4B3/6K1 w - - 0 1',
        frecce: [
          ['e2', 'a6'],
          ['e2', 'h5'],
          ['c6', 'd5'],
        ],
      },
    ],
  },
  {
    id: 'isolato',
    gruppo: 'mediogioco',
    titolo: 'Il pedone isolato',
    sottotitolo: 'Debolezza o forza? Dipende da chi gioca meglio',
    passi: [
      {
        titolo: 'Chi ha il pedone isolato attacca',
        testo:
          'Il pedone d4 non ha pedoni vicini: nessuno lo può difendere. In cambio dà spazio, case per i pezzi (e5, c5) e colonne semiaperte. Con il pedone isolato: tieni i pezzi, attacca il re, prepara la spinta d4-d5.',
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 1',
        mosse: ['f1e1', 'b7b6', 'a2a3', 'c8b7', 'd3c2'],
      },
      {
        titolo: 'Contro il pedone isolato',
        testo:
          'Se lo affronti tu: blocca la casa davanti al pedone (d5) con un pezzo, meglio un cavallo, e scambia i pezzi. Nel finale il pedone isolato diventa un bersaglio facile.',
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 b - - 0 1',
        mosse: ['c6b4', 'd3b1', 'b4d5'],
        frecce: [['d5', 'd4']],
      },
    ],
  },
  {
    id: 'greco',
    gruppo: 'mediogioco',
    titolo: 'Il sacrificio greco su h7',
    sottotitolo: 'L’attacco più classico al re arroccato',
    passi: [
      {
        titolo: 'Axh7+, Cg5+, Dh5',
        testo:
          'Re arroccato, nessun cavallo nero in f6 a difendere h7, il tuo pedone in e5, alfiere in d3, cavallo in f3 e donna pronta ad andare in h5: l’alfiere si sacrifica in h7, il cavallo dà scacco in g5 e la donna arriva in h5 minacciando matto.',
        fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 7',
        mosse: ['d3h7', 'g8h7', 'f3g5', 'h7g8', 'd1h5'],
      },
    ],
  },
]
