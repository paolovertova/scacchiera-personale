# Scacchiera Personale

App di scacchi in italiano per migliorare partendo dalle proprie partite: importa le partite da Chess.com,
le analizza con Stockfish direttamente nel browser, spiega gli errori e li trasforma in puzzle da ripassare.

Tutto gira sul dispositivo e i dati restano in IndexedDB. Facoltativo: login con email e password e sincronizzazione
tra iPad e computer tramite un progetto Firebase gratuito (piano Spark), con regole che proteggono i dati di ogni utente.

## Stato

Il lavoro procede in 8 fasi (vedi `riferimenti/demo/PIANO.md`).

- [x] **Fase 1 – Base**: struttura, navigazione, temi chiaro/scuro, scacchiera con 4 temi e 3 set di pezzi,
      promozione, frecce disegnate col dito, modalità concentrazione, impostazioni, database, PWA, pubblicazione automatica.
- [x] **Fase 2 – Import**: sincronizzazione incrementale da Chess.com, PGN incollati o da file, colore riconosciuto,
      lista con filtri e ricerca, visualizzatore della partita con orologi ([%clk]).
- [x] **Fase 3 – Revisione**: Stockfish 19 (WASM, in un Web Worker) con coda di analisi, classificazione delle mosse,
      precisione stile Lichess, barra e grafico della valutazione, varianti libere, "Gioca la migliore", "Riprova",
      riepilogo dell'allenatore, partite contro Stockfish (4 livelli) e analisi dal vivo nella scacchiera libera.
- [x] **Fase 4 – Spiegazioni**: per ogni errore un “Perché” in italiano con i temi tattici (matto concesso, matto sulla
  traversa, pezzo in presa, forchetta, inchiodatura, infilata, scoperta, promozione, catture, matti e tattiche non visti),
  un consiglio e i temi ricorrenti nel riepilogo; punto d’aggancio per un’IA, disattivato (`src/lib/spiegazioni/ai.ts`).
- [x] **Fase 5 – Puzzle**: ogni errore, errore grave e occasione persa diventa un puzzle (anche a più mosse),
  sessione del giorno con ripetizione spaziata SM-2, allenamento libero per fase e tema, mosse alternative accettate
  se Stockfish conferma che vincono, casa rossa e pezzo che torna indietro, suggerimento e soluzione.
- [x] **Fase 6 – Statistiche**: punteggio, Elo e precisione nel tempo, precisione ed errori per fase, errori e
  orologio (per tempo rimasto e per velocità della mossa), errori ricorrenti con allenamento dedicato, aperture
  col Bianco e col Nero, riepilogo settimanale nella pagina Oggi.
- [x] **Fase 7 – Impara e Aperture**: 10 aperture col Bianco e col Nero (idee, linea commentata, allenamento con
  albero delle varianti e ripasso a intervalli), repertorio personale (dove esci dalla teoria), nomi delle aperture
  in italiano; 10 lezioni tattiche con esempio animato ed esercizi (prima i tuoi puzzle, poi esercizi verificati
  con Stockfish, poi a richiesta puzzle di Lichess, licenza CC0).
- [x] **Fase 8 – Rifinitura e cloud**: backup in un file JSON (esporta e importa unendo i dati), login con email e
  password (Firebase Authentication), sincronizzazione con Firestore tra dispositivi (vince la modifica più recente,
  anche le eliminazioni), schermata di accesso facoltativa, configurazione per Firebase Hosting e regole di sicurezza,
  scacchiera più grande su iPad in orizzontale.

## Comandi

```bash
npm install
npm run dev      # sviluppo su http://localhost:5173
npm test         # test con Vitest
npm run build    # build di produzione in dist/
```

Per GitHub Pages la build usa `BASE_PATH=/scacchiera-personale/`; senza variabile la base è `/` (Firebase).

## Cloud con Firebase (facoltativo, gratis)

1. Su <https://console.firebase.google.com> crea un progetto (Google Analytics non serve).
2. **Authentication → Inizia → Metodo di accesso → Email/password**: attivalo.
   In **Impostazioni → Domini autorizzati** aggiungi `paolovertova.github.io`.
3. **Firestore Database → Crea database** (modalità produzione, località `eur3` o vicina).
   Nella scheda **Regole** incolla il contenuto di `firestore.rules` e pubblica.
4. **Impostazioni progetto → Le tue app → Web (`</>`)**: registra l'app e copia il blocco `firebaseConfig`.
5. Nell'app: **Impostazioni → Cloud e sincronizzazione**, incolla il blocco, salva, poi «Crea l'account».
   Sull'altro dispositivo incolla lo stesso blocco e accedi con la stessa email.
   Il progetto dell'app è già scritto in `src/lib/cloud/progetto.ts`: basta accedere. In alternativa si può usare la
   variabile GitHub `FIREBASE_CONFIG` (JSON) o incollare un'altra configurazione in Impostazioni.
6. Con il cloud configurato l'app è privata: senza accesso mostra solo la pagina con email e password.

La configurazione web di Firebase non è segreta: a proteggere i dati sono le regole (`utenti/{uid}` leggibile e
scrivibile solo da quell'utente). Il sito su GitHub Pages non contiene dati: partite e progressi stanno solo sui
dispositivi e, se attivo, nel tuo Firestore.

Per pubblicare anche su Firebase Hosting: `npm run build && npx firebase-tools deploy` (usa `firebase.json`).

## Struttura

```
src/
  app/          router, navigazione e struttura delle pagine
  components/   ui (bottoni, card…) e board (scacchiera, disegno, pezzi)
  pages/        una pagina per sezione
  lib/          logica pura e testata (scacchi, import, analisi, spiegazioni, puzzle,
                statistiche, aperture, impara, cloud, backup)
  hooks/        hook React condivisi
  store/        impostazioni, coda di analisi, cloud (zustand)
  db/           schema Dexie (IndexedDB)
  styles/       temi, scacchiera e set di pezzi
riferimenti/demo/  la demo di design usata come riferimento
```

## Licenze

Il progetto è distribuito sotto **GPL-3.0** (vedi `LICENSE`), compatibile con le librerie usate:
chessground (GPL-3.0) e Stockfish.js 19 (GPL-3.0, file in `public/engine/` con la sua licenza `COPYING.txt`).
Pezzi: cburnett e merida (GPL-2.0 o successiva), chessnut (Apache-2.0, Alexis Luengas).
