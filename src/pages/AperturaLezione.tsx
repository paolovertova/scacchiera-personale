import { Chess } from 'chess.js'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, Pause, Play, RotateCcw, Swords, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAssistente, useContestoAssistente } from '../store/assistente'
import type { Fatto } from '../lib/assistente/contesto'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ControlliMosse, ListaMosse } from '../components/board/ListaMosse'
import { Scacchiera, type PezzoPromozione } from '../components/board/Scacchiera'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Interruttore } from '../components/ui/Interruttore'
import { Segmentato } from '../components/ui/Segmentato'
import { db } from '../db/db'
import { useTastiMosse } from '../hooks/useTastiMosse'
import { imparata, mosseVariante, registraVariante, rispostaAvversario } from '../lib/aperture/albero'
import { APERTURE, type Apertura } from '../lib/aperture/dati'
import { suona, suonoMossa } from '../lib/audio/suoni'
import { numeroMossa, sanItaliano } from '../lib/chess/notazione'
import { descriviIntervallo } from '../lib/puzzle/sm2'
import NonTrovata from './NonTrovata'

type Passo = 'idee' | 'linea' | 'allenati'

/** Posizione dopo le prime `n` mosse di una lista SAN. */
function posizione(sans: string[], n: number) {
  const c = new Chess()
  let ultima: [string, string] | undefined
  for (const s of sans.slice(0, n)) {
    const m = c.move(s)
    ultima = [m.from, m.to]
  }
  return { fen: c.fen(), ultima }
}

/** Lezione di un'apertura: le idee, la linea commentata, poi l'allenamento contro l'albero delle varianti. */
/** Cosa sa Franci di un'apertura: descrizione e idee. */
function fattiApertura(a: Apertura): Fatto[] {
  return [
    { domanda: 'Spiegami questa apertura', testo: `${a.name} (${a.start}). ${a.desc}` },
    { domanda: 'Quali sono le idee principali?', testo: a.ideas.map((x, i) => `${i + 1}. ${x}.`).join('\n') },
  ]
}

const mosseItaliane = (sans: string[]) => sans.map((m, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${sanItaliano(m)}`).join(' ')

export default function AperturaLezione() {
  const { id } = useParams()
  const a = APERTURE.find((x) => x.id === id)
  if (!a) return <NonTrovata />
  return <Lezione key={a.id} a={a} />
}

function Lezione({ a }: { a: Apertura }) {
  const [params, setParams] = useSearchParams()
  const v = Math.min(a.vars.length - 1, Math.max(0, Number(params.get('v')) || 0))
  const passo = (['idee', 'linea', 'allenati'].includes(params.get('passo') ?? '') ? params.get('passo') : 'idee') as Passo
  const imposta = (nuovi: Record<string, string>) => {
    const p = new URLSearchParams(params)
    for (const [k, x] of Object.entries(nuovi)) p.set(k, x)
    if (!('mossa' in nuovi)) p.delete('mossa')
    setParams(p, { replace: true })
  }
  const ripassi = useLiveQuery(() => db.ripassiAperture.where('id').startsWith(`${a.id}:`).toArray(), [a.id])
  const imparate = new Set((ripassi ?? []).filter(imparata).map((r) => Number(r.id.split(':')[1])))
  useContestoAssistente(passo === 'idee' ? { pagina: `Apertura: ${a.name}, le idee`, mioColore: a.side, fatti: fattiApertura(a) } : undefined)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to={`/aperture?lato=${a.side}`} className="inline-flex items-center gap-1 text-sm text-mut hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden="true" /> Aperture
          </Link>
          <h1 className="mt-1 text-[clamp(26px,3.5vw,36px)] leading-tight font-extrabold">{a.name}</h1>
          <p className="text-sm text-mut">
            {a.start} · giochi col {a.side === 'w' ? 'Bianco' : 'Nero'} · {a.pop}
          </p>
        </div>
        {a.vars.length > 1 && (
          <Segmentato
            etichetta="Variante"
            valore={String(v)}
            onCambia={(x) => imposta({ v: x, passo: passo === 'allenati' ? 'allenati' : 'idee' })}
            opzioni={a.vars.map((x, k) => ({ valore: String(k), etichetta: `${x.name}${imparate.has(k) ? ' ✓' : ''}` }))}
          />
        )}
      </div>
      <div role="tablist" aria-label="Passi della lezione" className="mb-4 grid grid-cols-3 gap-2 sm:max-w-xl">
        {(
          [
            ['idee', '1', 'Le idee'],
            ['linea', '2', 'La linea'],
            ['allenati', '3', 'Allenati'],
          ] as const
        ).map(([k, n, t]) => (
          <button
            key={k}
            role="tab"
            aria-selected={passo === k}
            onClick={() => imposta({ passo: k })}
            className={clsx(
              'flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold',
              passo === k ? 'border-acct bg-acct/10 text-ink' : 'border-line bg-s1 text-mut hover:text-ink',
            )}
          >
            <span className={clsx('grid size-6 place-items-center rounded-full text-[12px]', passo === k ? 'bg-acc text-acc-ink' : 'bg-s2')}>{n}</span>
            {t}
          </button>
        ))}
      </div>
      {passo === 'allenati' ? (
        <Allenamento key={`${a.id}:${v}`} a={a} v={v} onVariante={(k) => imposta({ v: String(k), passo: 'allenati' })} />
      ) : (
        <Linea key={`${a.id}:${v}`} a={a} v={v} passo={passo} mossaIniziale={Number(params.get('mossa')) || 0} onPasso={(p) => imposta({ passo: p })} />
      )}
    </>
  )
}

function Linea({ a, v, passo, mossaIniziale, onPasso }: { a: Apertura; v: number; passo: Passo; mossaIniziale: number; onPasso: (p: Passo) => void }) {
  const sans = mosseVariante(a, v)
  const variante = a.vars[v]
  const [n, setN] = useState(passo === 'idee' ? sans.length : Math.min(sans.length, mossaIniziale))
  const [riproduci, setRiproduci] = useState(false)
  const vai = (k: number) => {
    setN(Math.max(0, Math.min(sans.length, k)))
    if (passo === 'idee') onPasso('linea')
  }
  useTastiMosse(n, sans.length, vai)
  useEffect(() => {
    if (!riproduci) return
    if (n >= sans.length) return setRiproduci(false)
    const t = setTimeout(() => setN((x) => x + 1), 1300)
    return () => clearTimeout(t)
  }, [riproduci, n, sans.length])
  const { fen, ultima } = useMemo(() => posizione(sans, n), [sans, n])
  useEffect(() => {
    if (n > 0) suonoMossa(sans[n - 1])
  }, [n, sans])
  const i = n - 1
  const mia = i >= 0 && (i % 2 === 0 ? 'w' : 'b') === a.side
  useContestoAssistente(
    passo === 'idee'
      ? undefined
      : {
          pagina: `Apertura: ${a.name}, variante ${variante.name}, la linea commentata`,
          fen,
          mioColore: a.side,
          mosse: mosseItaliane(sans.slice(0, n)),
          fatti: [
            ...(i >= 0 ? [{ domanda: 'Perché questa mossa?', testo: `${sanItaliano(sans[i])}: ${variante.c[i]}` }] : []),
            ...(n < sans.length ? [{ domanda: 'Cosa viene dopo?', testo: `Ora si gioca ${sanItaliano(sans[n])}: ${variante.c[n]}` }] : []),
            ...fattiApertura(a),
          ],
        },
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto grid w-full max-w-[min(100%,calc(100dvh-330px),700px)] gap-3 lg:max-w-[min(100%,calc(100dvh-250px),700px)]">
        <Scacchiera fen={fen} orientamento={a.side === 'w' ? 'white' : 'black'} ultimaMossa={ultima} etichetta={`${a.name}, ${variante.name}: posizione dopo ${n} semimosse`} />
        <div className="grid grid-cols-[1fr_auto] gap-1.5">
          <ControlliMosse indice={n} totale={sans.length} onVai={vai} />
          <Bottone
            piccolo
            aria-label={riproduci ? 'Pausa' : 'Riproduci la linea'}
            onClick={() => {
              if (passo === 'idee') onPasso('linea')
              if (!riproduci && n >= sans.length) setN(0)
              setRiproduci(!riproduci)
            }}
          >
            {riproduci ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </Bottone>
        </div>
      </div>
      {passo === 'idee' ? (
        <Card className="grid gap-4">
          <p>{a.desc}</p>
          <div>
            <p className="mb-2 text-[12px] font-semibold tracking-wide text-mut uppercase">Le idee da ricordare</p>
            <ol className="grid gap-2">
              {a.ideas.map((t, k) => (
                <li key={t} className="flex gap-3 rounded-xl bg-s2 p-3 text-sm">
                  <b className="grid size-6 shrink-0 place-items-center rounded-full bg-s3 text-[12px]">{k + 1}</b>
                  {t}
                </li>
              ))}
            </ol>
          </div>
          <p className="text-[13px] text-mut">
            Variante: {variante.name} · {Math.ceil(sans.length / 2)} mosse
          </p>
          <Bottone variante="primario" onClick={() => vai(0)}>
            Guarda la linea <ArrowRight aria-hidden="true" />
          </Bottone>
        </Card>
      ) : (
        <div className="grid gap-3">
          <Card className="p-4" aria-live="polite">
            {i < 0 ? (
              <>
                <p className="text-[12px] font-semibold tracking-wide text-mut uppercase">Posizione iniziale</p>
                <p className="mt-1.5 text-sm">Premi Avanti o Riproduci per vedere la linea mossa per mossa.</p>
              </>
            ) : (
              <>
                <p className="text-[12px] font-semibold tracking-wide text-mut uppercase">{mia ? 'La tua mossa' : 'Mossa dell’avversario'}</p>
                <p className="mt-1 font-titolo text-[22px] font-bold">
                  {numeroMossa(i)} {sanItaliano(sans[i])}
                </p>
                <p className="mt-1.5">{variante.c[i]}</p>
              </>
            )}
          </Card>
          <Card className="p-3">
            <ListaMosse mosse={sans} indice={n} onVai={vai} />
          </Card>
          {n >= sans.length && (
            <Bottone variante="primario" onClick={() => onPasso('allenati')}>
              Ora giocala tu <ArrowRight aria-hidden="true" />
            </Bottone>
          )}
        </div>
      )}
    </div>
  )
}

interface StatoAllenamento {
  giocate: string[] // SAN inglesi
  variante: number // la variante che si sta seguendo (può cambiare se l'avversario devia)
  errori: number
  aiuti: number
  esito: 'gioca' | 'risponde' | 'sbagliata' | 'finita'
  ultima?: [string, string]
  errata?: string // casa della mossa sbagliata
  messaggio?: string
}

function Allenamento({ a, v, onVariante }: { a: Apertura; v: number; onVariante: (v: number) => void }) {
  const navigate = useNavigate()
  const [varia, setVaria] = useState(false)
  const [s, setS] = useState<StatoAllenamento>({ giocate: [], variante: v, errori: 0, aiuti: 0, esito: 'gioca' })
  const [suggerimento, setSuggerimento] = useState<string | null>(null)
  const [ripasso, setRipasso] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const io = a.side
  const sans = mosseVariante(a, s.variante)
  const { fen } = useMemo(() => posizione(s.giocate, s.giocate.length), [s.giocate])
  const turno = new Chess(fen).turn()
  const commento = s.giocate.length ? a.vars[s.variante].c[s.giocate.length - 1] : null
  useContestoAssistente({
    pagina: `Apertura: ${a.name}, allenamento sulla variante ${a.vars[s.variante].name}`,
    fen,
    mioColore: io,
    segreto: s.esito !== 'finita',
    mosse: mosseItaliane(s.giocate),
    fatti: [...(commento ? [{ domanda: 'Perché l’ultima mossa?', testo: `${sanItaliano(s.giocate[s.giocate.length - 1])}: ${commento}` }] : []), ...fattiApertura(a)],
  })

  // L'avversario risponde da solo quando tocca a lui (il timer si annulla solo se si ricomincia o si esce)
  useEffect(() => {
    if (s.esito !== 'gioca' || turno === io) return
    const r = rispostaAvversario(a, s.giocate, s.variante, varia)
    if (!r) return
    setS((x) => ({ ...x, esito: 'risponde' }))
    const giocatePrima = s.giocate
    timer.current = setTimeout(() => {
      const c = new Chess(fen)
      const m = c.move(r.san)
      suonoMossa(m.san)
      const giocate = [...giocatePrima, r.san]
      const fine = giocate.length >= mosseVariante(a, r.variante).length
      setS((x) => ({ ...x, giocate, variante: r.variante, ultima: [m.from, m.to], esito: fine ? 'finita' : 'gioca', errata: undefined }))
      if (fine) concludi(r.variante)
    }, 600)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.giocate, s.esito, turno])
  useEffect(() => () => clearTimeout(timer.current), [])

  async function concludi(variante: number) {
    suona('giusto')
    const r = await registraVariante(a.id, variante, s.errori, s.aiuti)
    setRipasso(r.intervallo)
  }

  function muovi(da: string, ad: string, promozione?: PezzoPromozione) {
    if (s.esito !== 'gioca' && s.esito !== 'sbagliata') return
    const c = new Chess(fen)
    const m = c.move({ from: da, to: ad, promotion: promozione ?? 'q' })
    setSuggerimento(null)
    // giusta se è la mossa di una qualunque variante con la stessa storia (preferendo quella scelta)
    const atteso = sans[s.giocate.length]
    const altre = a.vars.map((_, k) => k).filter((k) => mosseVariante(a, k)[s.giocate.length] === m.san && mosseVariante(a, k).slice(0, s.giocate.length).join() === s.giocate.join())
    if (m.san === atteso || altre.length) {
      const variante = m.san === atteso ? s.variante : altre[0]
      suonoMossa(m.san)
      const giocate = [...s.giocate, m.san]
      const fine = giocate.length >= mosseVariante(a, variante).length
      setS((x) => ({ ...x, giocate, variante, ultima: [m.from, m.to], esito: fine ? 'finita' : 'gioca', errata: undefined, messaggio: `Giusto: ${sanItaliano(m.san)}` }))
      if (fine) concludi(variante)
      return
    }
    suona('sbagliato')
    // Franci suggerisce l'idea della mossa attesa, senza dirla
    const idea = a.vars[s.variante].c[s.giocate.length]
    if (idea) useAssistente.getState().dici(`Ricorda l’idea di questa mossa: «${idea}»`)
    setS((x) => ({
      ...x,
      errori: x.errori + 1,
      esito: 'sbagliata',
      errata: m.to,
      messaggio: `${sanItaliano(m.san)} non è la mossa della teoria qui. Il pezzo torna indietro: riprova.`,
    }))
  }

  function aiuto() {
    const atteso = sans[s.giocate.length]
    if (!atteso) return
    const m = new Chess(fen).move(atteso)
    setS((x) => ({ ...x, aiuti: x.aiuti + 1 }))
    // primo aiuto: il pezzo da muovere; secondo: anche la casa
    setSuggerimento(suggerimento ? `${m.from}${m.to}` : m.from)
  }

  function ricomincia() {
    clearTimeout(timer.current)
    setRipasso(null)
    setSuggerimento(null)
    setS({ giocate: [], variante: v, errori: 0, aiuti: 0, esito: 'gioca' })
  }

  const evidenzia: Record<string, string> = {}
  if (s.errata) evidenzia[s.errata] = 'err'
  if (suggerimento) {
    evidenzia[suggerimento.slice(0, 2)] = 'hint'
    if (suggerimento.length > 2) evidenzia[suggerimento.slice(2, 4)] = 'hint'
  }
  const prossima = a.vars[s.variante + 1] ? s.variante + 1 : null

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-300px),700px)] lg:max-w-[min(100%,calc(100dvh-230px),700px)]">
        <Scacchiera
          fen={fen}
          orientamento={io === 'w' ? 'white' : 'black'}
          mobile={s.esito === 'gioca' || s.esito === 'sbagliata' ? (io === 'w' ? 'white' : 'black') : 'nessuno'}
          onMossa={muovi}
          ultimaMossa={s.ultima}
          evidenzia={Object.keys(evidenzia).length ? evidenzia : undefined}
          etichetta={`Allenamento: ${a.name}`}
        />
      </div>
      <div className="grid gap-3">
        <Card className="grid gap-3 p-4" aria-live="polite">
          <p className="flex items-center gap-2 font-semibold">
            <span className={clsx('size-3.5 rounded-full border border-line', io === 'w' ? 'bg-white' : 'bg-black')} aria-hidden="true" />
            Gioca le mosse del {io === 'w' ? 'Bianco' : 'Nero'}: l’avversario risponde da solo.
          </p>
          {s.esito === 'sbagliata' && (
            <p className="flex items-start gap-2 text-sm font-semibold text-blun">
              <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {s.messaggio}
            </p>
          )}
          {s.esito === 'finita' ? (
            <p className="flex items-start gap-2 text-sm font-semibold text-best">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {s.errori === 0 ? `Variante ${a.vars[s.variante].name} completata senza errori: imparata!` : `Variante completata con ${s.errori} ${s.errori === 1 ? 'errore' : 'errori'}: rifalla senza errori per segnarla come imparata.`}
            </p>
          ) : null}
          {ripasso !== null && <p className="text-[13px] text-mut">Te la riproporrò {descriviIntervallo(ripasso)}.</p>}
          {commento && (
            <div className="rounded-xl bg-s2 p-3 text-sm">
              <p className="font-semibold">
                {numeroMossa(s.giocate.length - 1)} {sanItaliano(s.giocate[s.giocate.length - 1])}
              </p>
              <p className="mt-1 text-mut">{commento}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {s.esito !== 'finita' ? (
              <Bottone piccolo onClick={aiuto} disabled={turno !== io}>
                <Lightbulb aria-hidden="true" /> Suggerimento
              </Bottone>
            ) : (
              <>
                <Bottone piccolo onClick={() => navigate(`/gioca?fen=${encodeURIComponent(fen)}`)}>
                  <Swords aria-hidden="true" /> Continua contro Stockfish
                </Bottone>
                {prossima !== null && (
                  <Bottone piccolo variante="primario" onClick={() => onVariante(prossima)}>
                    Variante successiva: {a.vars[prossima].name} <ArrowRight aria-hidden="true" />
                  </Bottone>
                )}
              </>
            )}
            <Bottone piccolo variante="trasparente" onClick={ricomincia}>
              <RotateCcw aria-hidden="true" /> Ricomincia
            </Bottone>
          </div>
        </Card>
        {a.vars.length > 1 && (
          <Card className="p-4">
            <Interruttore
              etichetta="L’avversario può cambiare variante"
              descrizione="Risponde con una qualunque linea della teoria, come in partita."
              attivo={varia}
              onCambia={(x) => {
                setVaria(x)
                ricomincia()
              }}
            />
          </Card>
        )}
        <Link to="/aperture" className={classiBottone('trasparente', true)}>
          <ArrowLeft aria-hidden="true" /> Tutte le aperture
        </Link>
      </div>
    </div>
  )
}
