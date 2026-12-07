import { ArrowRight, BookOpen, Download, Puzzle, Swords, Target } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../db/db'
import { Scacchiera } from '../components/board/Scacchiera'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Chip } from '../components/ui/Chip'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { FASE_ATTUALE } from '../app/versione'
import { useImpostazioni } from '../store/impostazioni'

const PASSI: { icona: typeof Download; titolo: string; testo: string; fase: number; link?: string }[] = [
  { icona: Download, titolo: 'Importa le partite', testo: 'Da Chess.com con il tuo username, oppure incollando un PGN.', fase: 2, link: '/partite' },
  { icona: Target, titolo: 'Rivedi gli errori', testo: 'Stockfish analizza ogni mossa e ti mostra cosa era meglio.', fase: 3, link: '/partite' },
  { icona: Puzzle, titolo: 'Allenati ogni giorno', testo: 'I tuoi errori diventano puzzle da ripassare.', fase: 5, link: '/puzzle' },
  { icona: BookOpen, titolo: 'Studia le aperture', testo: 'Lezioni col Bianco e col Nero, con ripasso.', fase: 7 },
]

/** Pagina iniziale. Per ora accoglie e spiega il percorso; dalla Fase 5 mostrerà l'allenamento del giorno. */
export default function Oggi() {
  const username = useImpostazioni((s) => s.usernameChessCom)
  const ora = new Date().getHours()
  const saluto = ora < 12 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'
  const perSessione = useImpostazioni((s) => s.puzzlePerSessione)
  const puzzle = useLiveQuery(async () => ({ totali: await db.puzzle.count(), oggi: await db.puzzle.where('scadenza').belowOrEqual(Date.now()).count() }), [])

  return (
    <>
      <IntestazionePagina titolo={`${saluto}${username ? `, ${username}` : ''}`} sottotitolo="Ogni giorno un piccolo passo, partendo dai tuoi errori." />
      {puzzle && puzzle.totali > 0 && (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
              <Puzzle className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[20px] font-bold">Allenamento di oggi</h2>
              <p className="text-sm text-mut">
                {puzzle.oggi ? `${Math.min(puzzle.oggi, perSessione)} puzzle dai tuoi errori da ripassare` : 'Ripasso di oggi completato. Bravo!'}
              </p>
            </div>
          </div>
          <Link to={puzzle.oggi ? '/puzzle?avvia=oggi' : '/puzzle'} className={classiBottone(puzzle.oggi ? 'primario' : 'normale')}>
            {puzzle.oggi ? 'Inizia' : 'Allenamento libero'} <ArrowRight aria-hidden="true" />
          </Link>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="grid content-start gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[22px] font-bold">Come funziona</h2>
            <Chip>Fase {FASE_ATTUALE} di 8</Chip>
          </div>
          <ol className="grid gap-3">
            {PASSI.map(({ icona: Icona, titolo, testo, fase, link }, i) => (
              <li key={titolo} className="flex gap-3.5 rounded-xl bg-s2 p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-s3 text-acct">
                  <Icona className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {i + 1}. {titolo}
                  </p>
                  <p className="text-sm text-mut">{testo}</p>
                  {fase <= FASE_ATTUALE && link ? (
                    <Link to={link} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-acct">
                      Inizia ora <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="mt-1 text-xs text-mut">Disponibile dalla Fase {fase}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="grid content-start gap-4">
          <h2 className="text-[22px] font-bold">Già pronto</h2>
          <Link to="/scacchiera" className="block" aria-label="Apri la scacchiera libera">
            <Scacchiera fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" etichetta="Anteprima della scacchiera" frecceAuto={[{ orig: 'f8', dest: 'c5', brush: 'green' }]} />
          </Link>
          <p className="text-sm text-mut">
            La scacchiera libera: gioca mosse, torna indietro, disegna frecce col dito e scegli tema e pezzi nelle impostazioni.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/scacchiera" className={classiBottone('primario')}>
              Apri la scacchiera <ArrowRight aria-hidden="true" />
            </Link>
            <Link to="/gioca" className={classiBottone('normale')}>
              <Swords aria-hidden="true" /> Gioca contro Stockfish
            </Link>
          </div>
        </Card>
      </div>
    </>
  )
}
