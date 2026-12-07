# Scacchiera Personale

App di scacchi in italiano per migliorare partendo dalle proprie partite: importa le partite da Chess.com,
le analizza con Stockfish direttamente nel browser, spiega gli errori e li trasforma in puzzle da ripassare.

Tutto gira sul dispositivo: niente account, niente server, niente costi. I dati restano in IndexedDB.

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
- [ ] Fase 8 – Rifinitura, backup, Firebase (con login e sincronizzazione)

## Comandi

```bash
npm install
npm run dev      # sviluppo su http://localhost:5173
npm test         # test con Vitest
npm run build    # build di produzione in dist/
```

Per GitHub Pages la build usa `BASE_PATH=/scacchiera-personale/`; senza variabile la base è `/` (Firebase).

## Struttura

```
src/
  app/          router, navigazione e struttura delle pagine
  components/   ui (bottoni, card…) e board (scacchiera, disegno, pezzi)
  pages/        una pagina per sezione
  lib/          logica pura e testata (scacchi, import, partite, audio)
  hooks/        hook React condivisi
  store/        impostazioni (zustand, salvate nel localStorage)
  db/           schema Dexie (IndexedDB)
  styles/       temi, scacchiera e set di pezzi
riferimenti/demo/  la demo di design usata come riferimento
```

## Licenze

Il progetto è distribuito sotto **GPL-3.0** (vedi `LICENSE`), compatibile con le librerie usate:
chessground (GPL-3.0) e Stockfish.js 19 (GPL-3.0, file in `public/engine/` con la sua licenza `COPYING.txt`).
Pezzi: cburnett e merida (GPL-2.0 o successiva), chessnut (Apache-2.0, Alexis Luengas).
