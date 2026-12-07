// Aperture insegnate: mosse in notazione inglese (per chess.js), commenti in italiano.
// Ogni variante ha un commento per ogni semimossa (vedi i test).

export interface Variante {
  name: string
  moves: string // SAN inglesi separate da spazi
  c: string[] // un commento per semimossa
}

export interface Apertura {
  id: string
  name: string
  side: 'w' | 'b'
  start: string
  pop: string
  desc: string
  ideas: string[]
  vars: Variante[]
}

export const APERTURE: Apertura[] = [
 { id:'carokann', name:'Difesa Caro-Kann', side:'b', start:'1.e4 c6', pop:'Una delle difese più solide contro 1.e4',
   desc:'Il Nero prepara …d5 con il pedone c6 di supporto. Struttura di pedoni robusta, pochi rischi, e l\'alfiere campochiaro che esce prima di chiudersi con …e6.',
   ideas:['Gioca …c6 e …d5: sfidi subito il centro bianco','Porta fuori l\'alfiere in f5 (o g4) prima di giocare …e6','Contro la spinta e5, colpisci la catena con …c5'],
   vars:[
    { name:'Classica', moves:'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3', c:[
     'Il Bianco occupa il centro.','Prepara …d5: il pedone d5 sarà sostenuto dal pedone c6.','Il Bianco prende il centro con due pedoni.','La mossa tipica della Caro-Kann: attacca subito e4.',
     'Il cavallo difende e4.','Il Nero cambia al centro.','Il Bianco riprende con il cavallo, ben centralizzato.','L\'idea chiave: l\'alfiere esce prima di chiudersi con …e6.',
     'Attacca l\'alfiere e guadagna un tempo.','L\'alfiere si ritira ma resta sulla sua diagonale.','Minaccia h5 per intrappolare l\'alfiere.','Prepara una casa di ritirata in h7.',
     'Sviluppo del cavallo.','Il cavallo controlla e5 e impedisce Ce5.','Il pedone guadagna spazio sul lato di re.','L\'alfiere è al sicuro in h7.',
     'Il Bianco offre il cambio degli alfieri.','Il Nero cambia: pezzo attivo contro pezzo attivo.','Posizione tipica: il Nero continua con …e6, …Cgf6 e …Ae7, solido e senza debolezze.'] },
    { name:'Di spinta', moves:'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3', c:[
     'Il Bianco occupa il centro.','Prepara …d5.','Due pedoni al centro.','Attacca e4.',
     'Il Bianco spinge: guadagna spazio e chiude il centro.','Di nuovo l\'alfiere esce prima di …e6.','Sviluppo tranquillo (sistema Short).','Ora …e6 non chiude più l\'alfiere.',
     'Prepara l\'arrocco.','La spinta tipica: colpisce la catena di pedoni alla base, in d4.','Il Bianco rinforza d4. Il Nero continua con …Cc6 e …Db6, pressione su d4 e b2.'] },
    { name:'Di cambio', moves:'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4', c:[
     'Il Bianco occupa il centro.','Prepara …d5.','Due pedoni al centro.','Attacca e4.',
     'Il Bianco cambia subito.','Il Nero riprende verso il centro: struttura simmetrica.','L\'alfiere punta verso h7.','Il cavallo fa pressione su d4.',
     'Il Bianco protegge d4 con un pedone.','Sviluppo naturale, difende h7.','L\'alfiere controlla b8-h2.','Anche l\'alfiere nero esce attivo, prima di …e6: posizione pari e comoda.'] } ] },
 { id:'siciliana', name:'Difesa Siciliana', side:'b', start:'1.e4 c5', pop:'La risposta più giocata a 1.e4 nei tornei',
   desc:'Il Nero lotta per il centro in modo asimmetrico: cambia il pedone c contro il pedone d del Bianco. Gioco combattivo, con attacchi su lati opposti.',
   ideas:['Cambia …cxd4 per avere più pedoni centrali','La colonna c semiaperta è la tua strada per il contrattacco','Nella Najdorf …a6 controlla b5 e prepara …e5 o …b5'],
   vars:[
    { name:'Najdorf', moves:'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6', c:[
     'Il Bianco occupa il centro.','Controlla d4 da lato: niente simmetria.','Sviluppo e preparazione di d4.','Prepara …Cf6 senza permettere e5.',
     'Il Bianco apre il centro.','Cambio: il Nero ha un pedone centrale in più.','Il cavallo riprende al centro.','Attacca e4.',
     'Difende e4.','La mossa della Najdorf: controlla b5 e prepara l\'espansione.','Attacco inglese: il Bianco prepara f3, Dd2 e l\'arrocco lungo.','Il Nero guadagna spazio e caccia il cavallo.',
     'Il cavallo si ritira.','L\'alfiere controlla d5, la casa chiave della posizione.'] } ] },
 { id:'francese', name:'Difesa Francese', side:'b', start:'1.e4 e6', pop:'Classica e strategica, molto amata ai livelli club',
   desc:'Il Nero prepara …d5 con …e6. Il centro si blocca spesso e la partita diventa una lotta tra catene di pedoni. L\'alfiere in c8 è il pezzo da gestire.',
   ideas:['Prepara …d5 con …e6','Contro la spinta e5, attacca la catena con …c5 e …f6','Cerca di cambiare o attivare l\'alfiere in c8'],
   vars:[
    { name:'Classica', moves:'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5', c:[
     'Il Bianco occupa il centro.','Prepara …d5.','Due pedoni al centro.','Attacca e4.',
     'Difende e4.','Attacca di nuovo e4.','Inchioda il cavallo f6.','Schioda il cavallo.',
     'Il Bianco spinge e caccia il cavallo.','Il cavallo va in d7, pronto per …c5.','Cambio degli alfieri.','La donna riprende.',
     'Il Bianco sostiene e5 con il pedone f.','Il re va al sicuro.','Sviluppo.','La spinta tipica: colpisce la base d4.'] },
    { name:'Di spinta', moves:'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4', c:[
     'Il Bianco occupa il centro.','Prepara …d5.','Due pedoni al centro.','Attacca e4.',
     'Il Bianco chiude il centro e guadagna spazio.','Subito contro la base della catena.','Il Bianco difende d4 con un pedone.','Più pressione su d4.',
     'Il cavallo difende d4.','La donna attacca d4 e b2.','Prepara b4 per guadagnare spazio.','Il Nero blocca il lato di donna e toglie b4 al Bianco.'] } ] },
 { id:'scandinava', name:'Difesa Scandinava', side:'b', start:'1.e4 d5', pop:'Semplice da imparare, sorprende spesso al livello club',
   desc:'Il Nero attacca subito e4. Dopo il cambio la donna esce presto, ma in a5 è sicura e attiva. Posizioni chiare, piano facile.',
   ideas:['Dopo 2.exd5 riprendi con la donna','Porta la donna in a5, fuori dagli attacchi','Struttura solida con …c6, …Af5 ed …e6'],
   vars:[
    { name:'Principale', moves:'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6', c:[
     'Il Bianco occupa il centro.','Attacca subito e4.','Il Bianco cambia.','La donna riprende al centro.',
     'Attacca la donna con un tempo.','La donna va in a5: sicura e inchioda il cavallo c3.','Il Bianco occupa il centro.','Sviluppo.',
     'Sviluppo.','Casa di fuga per la donna e controllo di d5.','L\'alfiere punta su f7.','L\'alfiere esce prima di …e6.',
     'Schioda il cavallo c3: ora minaccia Cd5.','Struttura solida: il Nero è pronto ad arroccare.'] } ] },
 { id:'italiana', name:'Partita Italiana', side:'w', start:'1.e4 e5 2.Cf3 Cc6 3.Ac4', pop:'L\'apertura più giocata dai principianti ai campioni',
   desc:'Il Bianco sviluppa in fretta i pezzi verso il centro e punta l\'alfiere su f7. Nella versione moderna (Giuoco Pianissimo) si costruisce piano con c3 e d3.',
   ideas:['Sviluppa cavalli prima degli alfieri, arrocca presto','Alfiere in c4 contro il punto debole f7','Prepara d4 con c3, oppure manovra Cbd2-f1-g3'],
   vars:[
    { name:'Giuoco Pianissimo', moves:'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a5', c:[
     'Occupa il centro e libera alfiere e donna.','Il Nero risponde allo stesso modo.','Attacca e5.','Difende e5.',
     'L\'alfiere punta su f7, il punto più debole del Nero.','Il Nero fa lo stesso, mirando a f2.','Prepara d4 e una casa per l\'alfiere in c2.','Attacca e4.',
     'Difende e4 con calma.','Anche il Nero difende e5.','Il re al sicuro.','Il re nero al sicuro.',
     'La torre sostiene e4 e prepara Cbd2-f1.','Il Nero guadagna spazio e crea una casa per l\'alfiere in a7.'] } ] },
 { id:'spagnola', name:'Partita Spagnola', side:'w', start:'1.e4 e5 2.Cf3 Cc6 3.Ab5', pop:'La "Ruy Lopez": la regina delle aperture con 1.e4 e5',
   desc:'Il Bianco attacca il cavallo che difende e5, creando una pressione lenta ma costante. Piani ricchi, che insegnano la strategia.',
   ideas:['Pressione indiretta su e5 attraverso il cavallo c6','Alfiere in b3 sulla diagonale verso f7','Prepara d4 con c3 e h3'],
   vars:[
    { name:'Chiusa', moves:'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3', c:[
     'Occupa il centro.','Risposta simmetrica.','Attacca e5.','Difende e5.',
     'Attacca il difensore di e5.','Il Nero chiede all\'alfiere che cosa vuole fare.','L\'alfiere mantiene l\'inchiodatura.','Attacca e4.',
     'Arrocca: e4 è difeso indirettamente.','Sviluppo e preparazione dell\'arrocco.','La torre difende e4.','Si libera dalla pressione dell\'alfiere.',
     'L\'alfiere resta sulla diagonale verso f7.','Rinforza e5.','Prepara d4.','Il re nero al sicuro.','Impedisce …Ag4 prima di giocare d4.'] } ] },
 { id:'gambettodonna', name:'Gambetto di Donna', side:'w', start:'1.d4 d5 2.c4', pop:'L\'apertura di donna più classica',
   desc:'Il Bianco offre il pedone c4 per allontanare il pedone d5 dal centro. Nella variante rifiutata il Nero tiene il centro con …e6.',
   ideas:['c4 attacca il centro nero dal lato','Inchioda il cavallo f6 con Ag5','Arrocca e prepara la spinta e4 o l\'attacco di minoranza'],
   vars:[
    { name:'Rifiutato', moves:'d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6', c:[
     'Il Bianco occupa il centro con il pedone d.','Il Nero fa lo stesso.','Il gambetto: attacca d5.','Il Nero rifiuta e sostiene d5.',
     'Più pressione su d5.','Difende d5.','Inchioda il cavallo, difensore di d5.','Schioda il cavallo.',
     'Apre la diagonale dell\'alfiere f1.','Il re al sicuro.','Sviluppo.','Chiede all\'alfiere di decidere.',
     'L\'alfiere mantiene l\'inchiodatura.','Prepara …Ab7: l\'alfiere in fianchetto (variante Tartakower).'] } ] },
 { id:'londra', name:'Sistema Londra', side:'w', start:'1.d4 d5 2.Af4', pop:'Il sistema più popolare online: si gioca quasi sempre uguale',
   desc:'Il Bianco costruisce la stessa struttura contro quasi tutto: pedoni d4, e3, c3 e alfiere in f4. Poca teoria da ricordare, piani chiari.',
   ideas:['Alfiere in f4 prima di e3, così non resta chiuso','Triangolo di pedoni c3-d4-e3','Cavallo in e5 e attacco sul lato di re'],
   vars:[
    { name:'Principale', moves:'d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3', c:[
     'Il Bianco occupa il centro.','Il Nero fa lo stesso.','L\'alfiere esce prima di e3.','Sviluppo.',
     'Ora la catena e3-d4 è solida.','Il Nero apre l\'alfiere f8.','Sviluppo.','Colpisce il centro.',
     'Il triangolo di pedoni c3-d4-e3.','Più pressione su d4.','Il cavallo sostiene e4 ed e5.','Offre il cambio dell\'alfiere scuro.',
     'L\'alfiere evita il cambio e resta sulla diagonale.','Il re nero al sicuro.','Alfiere verso h7: il Bianco prepara Ce5 e l\'attacco.'] } ] },
 { id:'slava', name:'Difesa Slava', side:'b', start:'1.d4 d5 2.c4 c6', pop:'La difesa più solida contro il Gambetto di Donna',
   desc:'Il Nero difende d5 con il pedone c6 invece di …e6, così l\'alfiere campochiaro resta libero di uscire in f5. Struttura simile alla Caro-Kann, ma contro 1.d4.',
   ideas:['Sostieni d5 con …c6, lasciando libero l\'alfiere c8','Se puoi, prendi in c4 e sviluppa l\'alfiere in f5','Completa con …e6, …Ab4 e arrocco'],
   vars:[
    { name:'Principale', moves:'d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O', c:[
     'Il Bianco occupa il centro.','Il Nero fa lo stesso.','Il Gambetto di Donna: attacca d5.','La Slava: difende d5 senza chiudere l\'alfiere c8.',
     'Sviluppo.','Sviluppo, difende d5.','Più pressione su d5.','Ora il Nero prende il pedone.',
     'Impedisce …b5, che terrebbe il pedone in più.','L\'alfiere esce prima di …e6: è l\'idea della Slava.','Prepara a riprendere il pedone.','Apre la diagonale dell\'alfiere f8.',
     'Il Bianco recupera il pedone.','Inchioda il cavallo c3 e controlla e4.','Il re bianco al sicuro.','Il re nero al sicuro: posizione equilibrata e comoda.'] } ] },
 { id:'estindiana', name:'Difesa Est-Indiana', side:'b', start:'1.d4 Cf6 2.c4 g6', pop:'La difesa d\'attacco preferita contro 1.d4',
   desc:'Il Nero lascia il centro al Bianco, poi lo colpisce con …e5. Spesso il centro si chiude e il Nero attacca sul lato di re con …f5.',
   ideas:['Alfiere in fianchetto in g7, arrocco rapido','Colpisci il centro con …e5','Se il centro si chiude, attacca con …f5'],
   vars:[
    { name:'Classica', moves:'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7', c:[
     'Il Bianco occupa il centro.','Il Nero controlla e4 senza impegnare pedoni.','Più spazio al centro.','Prepara il fianchetto.',
     'Sviluppo.','L\'alfiere in g7 guarda il centro da lontano.','Il Bianco costruisce un grande centro.','Controlla e5.',
     'Sviluppo.','Il re al sicuro.','Prepara l\'arrocco.','Il colpo tipico contro il centro.',
     'Il re bianco al sicuro.','Più pressione su d4.','Il Bianco chiude il centro guadagnando spazio.','Il cavallo va in e7: prepara …Ce8 o …Cd7 e la spinta …f5.'] } ] }
];
