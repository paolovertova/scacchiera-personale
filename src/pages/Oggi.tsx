import { ArrowRight, CalendarCheck, Puzzle, Swords } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { db } from '../db/db'
import { RigaObiettivo } from '../components/piano/RigaObiettivo'
import { giornoDi } from '../lib/piano/attivita'
import { leggiPiano, pianoDellaSettimana, statoPiano } from '../lib/piano/settimana'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { useAssistente } from '../store/assistente'
import { useImpostazioni } from '../store/impostazioni'


/** Pagina iniziale. Per ora accoglie e spiega il percorso; dalla Fase 5 mostrerà l'allenamento del giorno. */
export default function Oggi() {
  const nome = useImpostazioni((s) => s.nome.trim() || s.usernameChessCom)
  const ora = new Date().getHours()
  const saluto = ora < 12 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'
  const perSessione = useImpostazioni((s) => s.puzzlePerSessione)
  const puzzle = useLiveQuery(
    async () => ({
      totali: await db.puzzle.count(),
      oggi: await db.puzzle.where('scadenza').belowOrEqual(Date.now()).count(),
      aperture: await db.ripassiAperture.where('scadenza').belowOrEqual(Date.now()).count(),
      apertureTotali: await db.ripassiAperture.count(),
    }),
    [],
  )

  // Franci saluta una volta al giorno (la prima volta si presenta)
  useEffect(() => {
    if (!puzzle) return
    const oggi = new Date().toDateString()
    const ultimo = localStorage.getItem('franci-saluto')
    if (ultimo === oggi) return
    localStorage.setItem('franci-saluto', oggi)
    const chi = nome.split(' ')[0]
    if (!ultimo) return useAssistente.getState().dici(`Ciao${chi ? ` ${chi}` : ''}, sono Franci, il tuo allenatore! Toccami quando vuoi: ti spiego la posizione, le aperture e i tuoi errori.`)
    const cose = [puzzle.oggi && `${Math.min(puzzle.oggi, perSessione)} puzzle`, puzzle.aperture && `${puzzle.aperture} ${puzzle.aperture === 1 ? 'apertura' : 'aperture'} da ripassare`].filter(Boolean)
    useAssistente.getState().dici(`${saluto}${chi ? ` ${chi}` : ''}! ${cose.length ? `Oggi ti aspettano ${cose.join(' e ')}.` : 'Oggi sei in pari: gioca una partita e poi la rivediamo insieme.'}`)
  }, [puzzle, nome, saluto, perSessione])

  return (
    <>
      <IntestazionePagina titolo={`${saluto}${nome ? `, ${nome}` : ''}`} sottotitolo="Ogni giorno un piccolo passo, partendo dai tuoi errori." />
      <PianoDiOggi />
      {puzzle && (puzzle.totali > 0 || puzzle.apertureTotali > 0) && (
        <Card className="mb-4 grid gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
              <Puzzle className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[20px] font-bold">Allenamento di oggi</h2>
              <p className="text-sm text-mut">{puzzle.oggi || puzzle.aperture ? 'Pochi minuti, partendo dai tuoi errori.' : 'Ripasso di oggi completato. Bravo!'}</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {puzzle.totali > 0 && (
              <Link to={puzzle.oggi ? '/puzzle?avvia=oggi' : '/puzzle'} className="flex items-center justify-between gap-3 rounded-xl bg-s2 p-3 hover:bg-s3">
                <span>
                  <b>Puzzle</b>
                  <br />
                  <span className="text-[13px] text-mut">{puzzle.oggi ? `${Math.min(puzzle.oggi, perSessione)} dai tuoi errori da ripassare` : 'Fatto per oggi · allenamento libero'}</span>
                </span>
                <ArrowRight className="size-4 text-acct" aria-hidden="true" />
              </Link>
            )}
            {puzzle.apertureTotali > 0 && (
              <Link to="/aperture" className="flex items-center justify-between gap-3 rounded-xl bg-s2 p-3 hover:bg-s3">
                <span>
                  <b>Aperture</b>
                  <br />
                  <span className="text-[13px] text-mut">{puzzle.aperture ? `${puzzle.aperture} ${puzzle.aperture === 1 ? 'variante' : 'varianti'} da ripassare` : 'Nessuna variante da ripassare'}</span>
                </span>
                <ArrowRight className="size-4 text-acct" aria-hidden="true" />
              </Link>
            )}
          </div>
        </Card>
      )}
      <div className="flex flex-wrap gap-2">
        <Link to="/scacchiera" className={classiBottone('normale')}>
          Scacchiera libera <ArrowRight aria-hidden="true" />
        </Link>
        <Link to="/gioca" className={classiBottone('normale')}>
          <Swords aria-hidden="true" /> Gioca contro Stockfish
        </Link>
      </div>
    </>
  )
}

/** Gli obiettivi di oggi del piano settimanale. */
function PianoDiOggi() {
  useEffect(() => {
    void pianoDellaSettimana()
  }, [])
  const oggi = useLiveQuery(async () => {
    const piano = await leggiPiano()
    if (!piano) return null
    const giorni = await statoPiano(piano)
    return { giorno: giorni.find((g) => g.data === giornoDi(Date.now())) ?? null, completi: giorni.filter((g) => g.completo).length }
  }, [])
  if (!oggi?.giorno) return null
  const { giorno, completi } = oggi
  const fatti = giorno.obiettivi.filter((o) => o.fatti >= o.quanti).length
  return (
    <Card className="mb-4 grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
            <CalendarCheck className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[20px] font-bold">Il piano di oggi</h2>
            <p className="text-sm text-mut">
              {giorno.completo ? 'Fatto tutto, bravo!' : `${fatti} di ${giorno.obiettivi.length} obiettivi`} · {completi}/7 giorni completati
            </p>
          </div>
        </div>
        <Link to="/piano" className="inline-flex items-center gap-1 text-sm font-semibold text-acct">
          Tutta la settimana <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-2">
        {giorno.obiettivi.map((o) => (
          <RigaObiettivo key={o.id} o={o} />
        ))}
      </ul>
    </Card>
  )
}
