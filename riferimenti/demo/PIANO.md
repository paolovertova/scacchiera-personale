# Scacchiera Personale – piano aggiornato

Demo di riferimento: https://claude.ai/artifact/49KLuda8c56vya1P7B6Snh
Stack: Vite + React + TypeScript, chess.js, chessground, Stockfish WASM in Web Worker, Dexie, Tailwind, Motion, Recharts, Vitest.
Pubblicazione: GitHub Pages durante lo sviluppo, Firebase Hosting in Fase 8.

## Fase 1 – Base
- Progetto, temi scuro/chiaro (senza `light-dark()`, compatibile con iOS meno recenti), navigazione (barra laterale / barra in basso con 6 voci)
- Scacchiera chessground con: drag & drop, **promozione a scelta**, **frecce e cerchi col dito** (modalità disegno, 4 colori) e tasto destro
- **4 temi scacchiera + 3 set di pezzi** (cburnett, merida, alpha: licenze libere)
- **Modalità concentrazione** (solo scacchiera e pulsanti)
- Impostazioni salvate, schema Dexie, PWA di base, deploy automatico

## Fase 2 – Import
- Chess.com (sincronizzazione incrementale, filtri), incolla PGN, file .pgn, riconoscimento colore
- **Salvataggio dei tempi dell'orologio** (`[%clk]` nel PGN di Chess.com) per l'analisi del tempo

## Fase 3 – Analisi e revisione
- Stockfish nel Web Worker, coda in background, MultiPV 2
- Classificazione: ottima, migliore, eccellente, buona, imprecisione, errore, **occasione mancata**, errore grave; precisione stile Lichess; fasi della partita
- **Revisione come Chess.com**: riepilogo per categoria, mossa migliore per ogni mossa, grafico, **varianti libere valutate da Stockfish**, "Gioca la migliore", "Riprova la mossa"
- **Gioca da qui contro Stockfish** (facile / medio / forte)
- **Riassunto dell'allenatore** in cima alla revisione

## Fase 4 – Spiegazioni
- Riconoscimento temi (presa, forchetta, inchiodatura, infilata, scoperta, matto, ottava traversa, pezzo intrappolato, pezzo non ripreso…) **testato su molte posizioni reali**
- Funzione `spiegaErrore()` come punto di estensione per l'AI (disattivata)

## Fase 5 – Puzzle
- Generazione multi-mossa, filtri, SM-2, sessione del giorno
- **Mosse alternative accettate se Stockfish conferma che vincono comunque**
- Feedback: casa rossa e pezzo che torna indietro, scacchiera mai bloccata

## Fase 6 – Statistiche
- Dashboard completa
- **Errori e orologio**: errori per tempo rimasto e per velocità della mossa
- **Errori ricorrenti**: errori simili raggruppati, con allenamento dedicato
- **Riepilogo settimanale** in Home

## Fase 7 – Impara e Aperture
- Lezioni tattiche con esempi animati (tutte e 10), database puzzle Lichess filtrato
- **Sezione Aperture col Bianco e col Nero**: le idee, la linea commentata, l'allenamento
- **Albero di varianti**: l'avversario può deviare dalla linea principale; fuori teoria si continua contro Stockfish
- **Repertorio personale**: dove esci dalla teoria nelle tue partite, con ripasso mirato
- **Ripasso a ripetizione spaziata anche per le aperture**, incluso nella sessione del giorno

## Fase 8 – Rifinitura
- PWA installabile, suoni, backup JSON, prestazioni, Firebase Hosting (COOP/COEP se passiamo a Stockfish multi-thread)
- Layout iPad orizzontale con scacchiera più grande
- Login con Firebase Authentication (email e password) e sincronizzazione dei dati su Firestore tra iPad e computer, protetti da regole per utente

Ogni fase: test Vitest sulla logica, commit e push, link da provare in Safari.
