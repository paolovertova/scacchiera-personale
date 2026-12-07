import { Chess } from 'chess.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowRight, CloudDownload, Pause, Play, RotateCcw, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useContestoAssistente } from '../store/assistente'
import { Link, useParams } from 'react-router'
import { Scacchiera } from '../components/board/Scacchiera'
import type { Forma } from '../lib/chess/disegno'
import { Risolutore, type EsitoPuzzle } from '../components/puzzle/Risolutore'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { db, type Puzzle } from '../db/db'
import { suonoMossa } from '../lib/audio/suoni'
import { LEZIONI, type EsercizioLezione, type Lezione } from '../lib/impara/lezioni'
import { scaricaPuzzleLichess } from '../lib/impara/lichess'
import { leggiLivello, registraRisultato, useLivello } from '../lib/impara/livello'
import { caricaTema, scegliPerLivello, type EsercizioConRating } from '../lib/impara/pacchetti'
import { SceltaLivello } from '../components/impara/SceltaLivello'
import { registraTentativo } from '../lib/puzzle/archivio'
import { segnaEsercizio } from '../lib/piano/attivita'
import { chiaveProgressi } from './Impara'
import NonTrovata from './NonTrovata'

/** Un esercizio della lezione nel formato del risolutore dei puzzle. */
const comePuzzle = (e: EsercizioLezione): Puzzle => ({
  id: e.id,
  partitaId: '',
  semimossa: 0,
  fen: e.fen,
  soluzione: e.soluzione,
  temi: [],
  fase: 'mediogioco',
  attesa: e.attesa.cp === null && e.attesa.mate === null ? undefined : e.attesa,
  facilita: 2.5,
  intervallo: 0,
  ripetizioni: 0,
  scadenza: 0,
})

type Voce = { tipo: 'mio'; puzzle: Puzzle } | { tipo: 'lezione'; esercizio: EsercizioLezione } | { tipo: 'lichess'; esercizio: EsercizioConRating }

/** Tutti gli esercizi dei pacchetti di una lezione, senza doppioni. */
async function esercizitPacchetti(l: Lezione): Promise<EsercizioConRating[]> {
  const liste = await Promise.all(l.pacchetti.map(caricaTema))
  const visti = new Set<string>()
  return liste.flat().filter((e) => !visti.has(e.id) && visti.add(e.id))
}

/** Quanti esercizi di Lichess caricare alla volta. */
const BLOCCO = 20

export default function LezioneImpara() {
  const { id } = useParams()
  const l = LEZIONI.find((x) => x.id === id)
  if (!l) return <NonTrovata />
  return <Contenuto key={l.id} l={l} />
}

function Contenuto({ l }: { l: Lezione }) {
  const [inEsercizi, setInEsercizi] = useState(false)
  return (
    <>
      <div className="mb-5">
        <Link to="/impara" className="inline-flex items-center gap-1 text-sm text-mut hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> Impara
        </Link>
        <h1 className="mt-1 text-[clamp(26px,3.5vw,36px)] leading-tight font-extrabold">{l.titolo}</h1>
      </div>
      {inEsercizi ? <Esercizi l={l} onIndietro={() => setInEsercizi(false)} /> : <Spiegazione l={l} onEsercizi={() => setInEsercizi(true)} />}
    </>
  )
}

/** Il testo della lezione con l'esempio animato. */
function Spiegazione({ l, onEsercizi }: { l: Lezione; onEsercizi: () => void }) {
  const [n, setN] = useState(0)
  const [va, setVa] = useState(true)
  // senza esempio scritto a mano: il puzzle più facile del pacchetto, con la sua soluzione
  const daPacchetto = useLiveQuery(async () => {
    if (l.esempio) return null
    const tutti = await esercizitPacchetti(l)
    const e = scegliPerLivello(tutti, 700, new Set(), 1, () => 0)[0]
    if (!e) return null
    return { fen: e.fen, mosse: e.soluzione.map((u) => [u.slice(0, 2), u.slice(2, 4)] as [string, string]), frecce: [] as [string, string][] }
  }, [l])
  const esempio = l.esempio ?? daPacchetto ?? null
  const passi = useMemo(() => {
    if (!esempio) return [{ fen: new Chess().fen(), ultima: undefined as [string, string] | undefined, san: '' }]
    const c = new Chess(esempio.fen)
    const r = [{ fen: c.fen(), ultima: undefined as [string, string] | undefined, san: '' }]
    for (const [da, a] of esempio.mosse) {
      const m = c.move({ from: da, to: a, promotion: 'q' })
      r.push({ fen: c.fen(), ultima: [da, a], san: m.san })
    }
    return r
  }, [esempio])
  useContestoAssistente({
    pagina: `Lezione di tattica: ${l.titolo}`,
    fen: passi[n]?.fen,
    fatti: [{ domanda: 'Spiegami la lezione', testo: l.testo }],
  })
  useEffect(() => {
    if (!va || passi.length < 2) return
    const t = setTimeout(() => setN((x) => (x + 1) % passi.length), n === passi.length - 1 ? 2600 : 1300)
    return () => clearTimeout(t)
  }, [va, n, passi.length])
  useEffect(() => {
    if (n > 0) suonoMossa(passi[n].san)
  }, [n, passi])
  const frecce: Forma[] = n === passi.length - 1 || passi.length === 1 ? [] : (esempio?.frecce ?? []).map(([a, b]) => ({ orig: a, dest: b, brush: 'green' }))
  const orientamento = new Chess(passi[0].fen).turn() === 'w' ? 'white' : 'black'

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto grid w-full max-w-[min(100%,calc(100dvh-300px),600px)] gap-2">
        <Scacchiera fen={passi[n].fen} orientamento={orientamento} ultimaMossa={passi[n].ultima} frecceAuto={n > 0 ? frecce : []} etichetta={`Esempio: ${l.titolo}`} />
        {passi.length > 1 && (
          <div className="flex gap-2">
            <Bottone piccolo onClick={() => setVa(!va)} aria-label={va ? 'Ferma l’esempio' : 'Riproduci l’esempio'}>
              {va ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </Bottone>
            <Bottone
              piccolo
              variante="trasparente"
              onClick={() => {
                setN(0)
                setVa(true)
              }}
            >
              <RotateCcw aria-hidden="true" /> Da capo
            </Bottone>
          </div>
        )}
      </div>
      <Card className="grid content-start gap-4">
        <p className="text-[17px] leading-relaxed">{l.testo}</p>
        {!l.esempio && daPacchetto && <p className="text-[13px] text-mut">L’esempio è un puzzle facile di Lichess: guarda la soluzione animata.</p>}
        <SceltaLivello />
        <Bottone variante="primario" onClick={onEsercizi}>
          Agli esercizi <ArrowRight aria-hidden="true" />
        </Bottone>
      </Card>
    </div>
  )
}

/** Esercizi: prima i miei puzzle con questo tema, poi quelli della lezione, poi quelli di Lichess del mio livello. */
function Esercizi({ l, onIndietro }: { l: Lezione; onIndietro: () => void }) {
  const miei = useLiveQuery(async () => (await db.puzzle.toArray()).filter((p) => p.temi.some((t) => (l.temi as string[]).includes(t))).slice(0, 6), [l])
  const livello = useLivello()
  const [online, setOnline] = useState<EsercizioConRating[]>([])
  const [scarico, setScarico] = useState<string | null>(null)
  const [pos, setPos] = useState(0)
  const [risolti, setRisolti] = useState(0)
  const [fatti, setFatti] = useState(0)
  const elenco: Voce[] = useMemo(
    () => [
      ...(miei ?? []).map((p) => ({ tipo: 'mio' as const, puzzle: p })),
      ...l.esercizi.map((e) => ({ tipo: 'lezione' as const, esercizio: e })),
      ...online.map((e) => ({ tipo: 'lichess' as const, esercizio: e })),
    ],
    [miei, l, online],
  )

  /** Altri esercizi dal pacchetto, scelti in base al livello; senza pacchetti, uno alla volta da Lichess. */
  async function altri(vai = false) {
    setScarico('Preparo gli esercizi…')
    const tutti = await esercizitPacchetti(l)
    const giaFatti = new Set([...(((await db.meta.get(chiaveProgressi(l.id)))?.valore as string[] | undefined) ?? []), ...online.map((e) => e.id)])
    const { livello: lv } = await leggiLivello()
    let nuovi = scegliPerLivello(tutti, lv, giaFatti, BLOCCO)
    if (!nuovi.length) {
      try {
        const e = await scaricaPuzzleLichess(l.pacchetti[0])
        nuovi = e ? [e] : []
      } catch {
        return setScarico('Non riesco a caricare altri esercizi: controlla la connessione e riprova.')
      }
    }
    setOnline((x) => [...x, ...nuovi])
    if (vai) setPos(elenco.length)
    setScarico(null)
  }

  // all'apertura: subito il primo blocco di esercizi del tuo livello
  useEffect(() => {
    void altri()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l])

  async function finito(v: Voce, e: EsitoPuzzle) {
    const ok = !e.soluzioneVista && e.errori === 0
    setFatti((x) => x + 1)
    void segnaEsercizio(l.id) // per il piano d'allenamento
    if (ok) setRisolti((x) => x + 1)
    if (v.tipo === 'mio') return registraTentativo(v.puzzle.id, e)
    if (v.tipo === 'lichess') await registraRisultato(v.esercizio.rating, ok)
    if (ok) {
      const chiave = chiaveProgressi(l.id)
      const prima = ((await db.meta.get(chiave))?.valore as string[] | undefined) ?? []
      if (!prima.includes(v.esercizio.id)) await db.meta.put({ chiave, valore: [...prima, v.esercizio.id] })
    }
  }

  if (miei === undefined) return null
  const corrente = elenco[pos]
  if (!corrente && scarico?.endsWith('…') && !fatti) return <Card className="mx-auto max-w-lg py-10 text-center text-mut">{scarico}</Card>
  if (!corrente) {
    return (
      <Card className="mx-auto grid max-w-lg justify-items-center gap-3 py-10 text-center">
        <Trophy className="size-12 text-acct" aria-hidden="true" />
        <h2 className="text-[22px] font-bold">
          Blocco finito: {risolti} su {fatti} al primo colpo
        </h2>
        <p className="text-sm text-mut">
          Vuoi allenarti ancora su questo tema? Ti preparo altri {BLOCCO} esercizi del tuo livello{livello ? ` (≈ ${livello.livello})` : ''}.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Bottone variante="primario" onClick={() => void altri(true)} disabled={!!scarico && scarico.endsWith('…')}>
            <CloudDownload aria-hidden="true" /> Altri {BLOCCO} esercizi
          </Bottone>
          <Bottone onClick={onIndietro}>Rileggi la lezione</Bottone>
        </div>
        {scarico && <p className="text-sm text-mut">{scarico}</p>}
      </Card>
    )
  }

  const etichetta =
    corrente.tipo === 'mio' ? 'Dalla tua partita' : corrente.tipo === 'lichess' ? `Lichess · rating ${corrente.esercizio.rating}` : 'Esercizio della lezione'
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Bottone piccolo variante="trasparente" onClick={onIndietro}>
          <ArrowLeft aria-hidden="true" /> Lezione
        </Bottone>
        <span className="text-mut">
          {etichetta} · {pos + 1} di {elenco.length}
          {scarico?.endsWith('…') ? ' · carico…' : ''}
        </span>
        <SceltaLivello compatto />
      </div>
      <Risolutore
        key={`${pos}`}
        puzzle={corrente.tipo === 'mio' ? corrente.puzzle : comePuzzle(corrente.esercizio)}
        ultimaIniziale={corrente.tipo === 'mio' ? undefined : corrente.esercizio.ultima}
        onFinito={(e) => finito(corrente, e)}
        onProssimo={() => setPos(pos + 1)}
        testoProssimo={pos + 1 >= elenco.length ? 'Fine' : 'Prossimo'}
      />
    </>
  )
}
