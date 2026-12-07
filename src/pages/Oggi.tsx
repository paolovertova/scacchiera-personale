import { ArrowRight, BookOpen, CalendarCheck, Download, Puzzle, Swords, Target, ThumbsUp, TriangleAlert } from 'lucide-react'
import { Robot } from '../components/assistente/Robot'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { db, type Analisi } from '../db/db'
import { riepilogoSettimana } from '../lib/statistiche/calcola'
import { calcolaResoconto, priorita, type Resoconto } from '../lib/statistiche/resoconto'
import { RigaObiettivo } from '../components/piano/RigaObiettivo'
import { giornoDi } from '../lib/piano/attivita'
import { leggiPiano, pianoDellaSettimana, statoPiano } from '../lib/piano/settimana'
import { Scacchiera } from '../components/board/Scacchiera'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Chip } from '../components/ui/Chip'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { FASE_ATTUALE } from '../app/versione'
import { useAssistente } from '../store/assistente'
import { useImpostazioni } from '../store/impostazioni'

const PASSI: { icona: typeof Download; titolo: string; testo: string; fase: number; link?: string }[] = [
  { icona: Download, titolo: 'Importa le partite', testo: 'Da Chess.com con il tuo username, oppure incollando un PGN.', fase: 2, link: '/partite' },
  { icona: Target, titolo: 'Rivedi gli errori', testo: 'Stockfish analizza ogni mossa e ti mostra cosa era meglio.', fase: 3, link: '/partite' },
  { icona: Puzzle, titolo: 'Allenati ogni giorno', testo: 'I tuoi errori diventano puzzle da ripassare.', fase: 5, link: '/puzzle' },
  { icona: BookOpen, titolo: 'Studia le aperture', testo: 'Lezioni col Bianco e col Nero, con ripasso.', fase: 7, link: '/aperture' },
]

/** Pagina iniziale. Per ora accoglie e spiega il percorso; dalla Fase 5 mostrerà l'allenamento del giorno. */
export default function Oggi() {
  const nome = useImpostazioni((s) => s.nome.trim() || s.usernameChessCom)
  const ora = new Date().getHours()
  const saluto = ora < 12 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'
  const perSessione = useImpostazioni((s) => s.puzzlePerSessione)
  const resoconto = useLiveQuery(async () => {
    const [partite, analisi, puzzle] = await Promise.all([db.partite.toArray(), db.analisi.toArray(), db.puzzle.toArray()])
    return calcolaResoconto(partite, new Map(analisi.map((a) => [a.partitaId, a] as [string, Analisi])), puzzle)
  }, [])
  const settimana = resoconto?.settimana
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
    if (!resoconto) return
    localStorage.setItem('franci-saluto', oggi)
    const chi = nome.split(' ')[0]
    // una volta a settimana, al posto del saluto, il resoconto
    const sett = settimanaDellAnno(new Date())
    if (ultimo && localStorage.getItem('franci-resoconto') !== sett && (resoconto.settimana.questa.partite || resoconto.errori.length)) {
      localStorage.setItem('franci-resoconto', sett)
      return useAssistente.getState().dici(fraseResoconto(resoconto, `${saluto}${chi ? ` ${chi}` : ''}`))
    }
    if (!ultimo) return useAssistente.getState().dici(`Ciao${chi ? ` ${chi}` : ''}, sono Franci, il tuo allenatore! Toccami quando vuoi: ti spiego la posizione, le aperture e i tuoi errori.`)
    const cose = [puzzle.oggi && `${Math.min(puzzle.oggi, perSessione)} puzzle`, puzzle.aperture && `${puzzle.aperture} ${puzzle.aperture === 1 ? 'apertura' : 'aperture'} da ripassare`].filter(Boolean)
    useAssistente.getState().dici(`${saluto}${chi ? ` ${chi}` : ''}! ${cose.length ? `Oggi ti aspettano ${cose.join(' e ')}.` : 'Oggi sei in pari: gioca una partita e poi la rivediamo insieme.'}`)
  }, [puzzle, nome, saluto, perSessione, resoconto])

  return (
    <>
      <IntestazionePagina titolo={`${saluto}${nome ? `, ${nome}` : ''}`} sottotitolo="Ogni giorno un piccolo passo, partendo dai tuoi errori." />
      {resoconto && priorita(resoconto).length > 0 && <CosaMigliorare righe={priorita(resoconto)} />}
      <PianoDiOggi />
      {settimana && (settimana.questa.partite > 0 || settimana.questa.puzzle > 0) && <Settimana dati={settimana} />}
      {resoconto && resoconto.forti.length > 0 && <ResocontoFranci r={resoconto} />}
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

/** Riepilogo degli ultimi 7 giorni, confrontato con la settimana prima. */
function Settimana({ dati }: { dati: ReturnType<typeof riepilogoSettimana> }) {
  const { questa: q, precedente: p } = dati
  const diff = q.precisione !== null && p.precisione !== null ? q.precisione - p.precisione : null
  const frase =
    diff === null
      ? q.precisione !== null
        ? `Precisione media ${Math.round(q.precisione)}%.`
        : 'Analizza le partite per vedere la precisione.'
      : Math.abs(diff) < 1
        ? `Precisione stabile, ${Math.round(q.precisione!)}%.`
        : diff > 0
          ? `Precisione in crescita: ${Math.round(q.precisione!)}% (+${Math.round(diff)} rispetto alla settimana prima).`
          : `Precisione in calo: ${Math.round(q.precisione!)}% (${Math.round(diff)} rispetto alla settimana prima).`
  return (
    <Card className="mb-4 grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold">La tua settimana</h2>
        <Link to="/statistiche" className="inline-flex items-center gap-1 text-sm font-semibold text-acct">
          Statistiche <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Partite', String(q.partite), p.partite ? `${p.partite} la settimana prima` : ''],
          ['Risultati', `${q.vinte}–${q.patte}–${q.perse}`, 'vinte, patte, perse'],
          ['Precisione', q.precisione === null ? '–' : `${Math.round(q.precisione)}%`, p.precisione === null ? '' : `prima ${Math.round(p.precisione)}%`],
          ['Puzzle', String(q.puzzle), 'ripassati'],
        ].map(([k, v, n]) => (
          <div key={k} className="rounded-xl bg-s2 p-3">
            <dt className="text-[12px] text-mut">{k}</dt>
            <dd className="font-titolo text-[22px] font-bold tabular-nums">{v}</dd>
            {n && <dd className="text-[11.5px] text-mut">{n}</dd>}
          </div>
        ))}
      </dl>
      <p className="text-sm text-mut">{frase}</p>
    </Card>
  )
}

/** «2026-W49»: per dire il resoconto una volta sola a settimana. */
function settimanaDellAnno(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  const inizio = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return `${t.getUTCFullYear()}-W${Math.ceil(((t.getTime() - inizio.getTime()) / 86_400_000 + 1) / 7)}`
}

/** Il resoconto detto da Franci nel fumetto. */
function fraseResoconto(r: Resoconto, saluto: string) {
  const q = r.settimana.questa
  const parti = [`${saluto}! Ecco il resoconto della settimana.`]
  if (q.partite) parti.push(`Hai giocato ${q.partite} ${q.partite === 1 ? 'partita' : 'partite'}: ${q.vinte} vinte, ${q.patte} patte, ${q.perse} perse.`)
  if (r.errori[0]) parti.push(`L’errore che ripeti di più è ${r.errori[0].nome.toLowerCase()}${r.errori[0].lezione ? `: questa settimana allenati con la lezione «${r.errori[0].lezione.titolo}».` : '.'}`)
  return parti.join(' ')
}

/** In cima a «Oggi»: le 3 cose da migliorare, ognuna con il pulsante per allenarti. */
function CosaMigliorare({ righe }: { righe: ReturnType<typeof priorita> }) {
  return (
    <Card className="mb-4 grid gap-3">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[20px] font-bold">Cosa migliorare</h2>
          <p className="text-sm text-mut">Dalle tue partite analizzate, in ordine di importanza.</p>
        </div>
      </div>
      <ol className="grid gap-2">
        {righe.map((p, i) => (
          <li key={p.testo}>
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-s2 p-3">
              <b className="grid size-7 shrink-0 place-items-center rounded-full bg-s3 text-[13px]">{i + 1}</b>
              <span className="min-w-0 flex-1 text-[15px]">{p.testo}</span>
              {p.lezione && (
                <Link to={p.lezione.percorso} className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-[var(--acc)] px-3 text-sm font-semibold text-acc-ink">
                  Allenati <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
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

/** I tuoi punti forti, secondo Franci. */
function ResocontoFranci({ r }: { r: Resoconto }) {
  return (
    <Card className="mb-4 grid gap-3">
      <div className="flex items-center gap-3">
        <Robot dimensione={40} />
        <div>
          <h2 className="text-[20px] font-bold">I tuoi punti forti</h2>
          <p className="text-sm text-mut">Secondo Franci, dalle tue partite.</p>
        </div>
      </div>
      <ul className="grid gap-1.5 text-[15px]">
        {r.forti.slice(0, 3).map((p) => (
          <li key={p.testo} className="flex gap-2">
            <ThumbsUp className="mt-0.5 size-4 shrink-0 text-acct" aria-hidden="true" />
            {p.testo}
          </li>
        ))}
      </ul>
    </Card>
  )
}
