# Istruzioni di lavoro

App personale di scacchi: scarica e analizza le partite, puzzle sugli errori e da Lichess, piano di allenamento, e Franci, il coach (un gattino nero con gli occhi verdi, disegnato in SVG in `Robot.tsx`).

## Come parlare
- Rispondi sempre in **italiano**, semplice e diretto: chi usa l'app non è un programmatore.
- Alla fine di ogni lavoro un breve riepilogo: cosa è cambiato, dove si trova nell'app, cosa è stato provato.
- Ricorda di dire «apri l'app e premi **Aggiorna**» dopo ogni pubblicazione.
- Se l'utente dice «aspetta» o «stop», fermati e aspetta.

## Regole
- Tutto **gratis**: niente servizi o librerie a pagamento.
- Le chiavi API sono segrete: si incollano nell'app, **mai** in chat. Non chiederle.
- Niente identificativi di modelli AI nel codice o nei commit.
- Niente pull request se non richieste: si lavora su `main`.
- Non copiare immagini o personaggi protetti (es. gli avatar di altri siti di scacchi): solo disegni originali.

## Tecnica
- Vite, React 19, TypeScript, Tailwind, chess.js, chessground, Dexie (IndexedDB), zustand, Firebase, Vitest, oxlint, PWA.
- Stile: niente punto e virgola, apici singoli, righe lunghe, commenti in italiano. Non lanciare Prettier sui file esistenti.
- Le icone in `public/icone/*.png` si generano dall'SVG `public/icona.svg` (con Playwright), a colori pieni, senza ridurre la palette.

## Prima di pubblicare
1. `npx tsc -b`, `npx oxlint src`, `npx vitest run`: tutto pulito.
2. Prova nel browser con Playwright (già installato) su `vite preview`, controllando che non ci siano errori in pagina.
3. Commit con:
   `git -c user.name="paolovertova" -c user.email="paolovertova@users.noreply.github.com" commit`
4. `git push`, poi controlla che il workflow `deploy.yml` finisca con successo (`gh run list` / `gh run view`).
