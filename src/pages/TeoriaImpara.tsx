import { Chess } from 'chess.js'
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw, Swords } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Scacchiera } from '../components/board/Scacchiera'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { suonoMossa } from '../lib/audio/suoni'
import type { Forma } from '../lib/chess/disegno'
import { TEORIA, type LezioneTeoria } from '../lib/impara/teoria'
import { segnaTeoria } from '../lib/piano/attivita'
import { useContestoAssistente } from '../store/assistente'
import NonTrovata from './NonTrovata'

export default function TeoriaImpara() {
  const { id } = useParams()
  const t = TEORIA.find((x) => x.id === id)
  if (!t) return <NonTrovata />
  return <Lezione key={t.id} t={t} />
}

/** Una lezione di teoria: passo per passo, con le mosse animate sulla scacchiera. */
function Lezione({ t }: { t: LezioneTeoria }) {
  const [passo, setPasso] = useState(0)
  const p = t.passi[passo]
  const [n, setN] = useState(0)
  const [va, setVa] = useState(true)

  const posizioni = useMemo(() => {
    const c = new Chess(p.fen)
    const r = [{ fen: c.fen(), ultima: undefined as [string, string] | undefined, san: '' }]
    for (const u of p.mosse ?? []) {
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
      r.push({ fen: c.fen(), ultima: [m.from, m.to], san: m.san })
    }
    return r
  }, [p])

  // arrivato all'ultimo passo, la lezione conta come fatta (per il piano d'allenamento)
  useEffect(() => {
    if (passo === t.passi.length - 1) void segnaTeoria(t.id)
  }, [passo, t])

  // a ogni passo si riparte dall'inizio dell'animazione
  useEffect(() => {
    setN(0)
    setVa(true)
  }, [passo])

  useEffect(() => {
    if (!va || posizioni.length < 2) return
    const ultima = n === posizioni.length - 1
    const timer = setTimeout(() => setN((x) => (x + 1) % posizioni.length), ultima ? 3000 : n === 0 ? 1600 : 1300)
    return () => clearTimeout(timer)
  }, [va, n, posizioni.length])

  useEffect(() => {
    if (n > 0) suonoMossa(posizioni[n].san)
  }, [n, posizioni])

  useContestoAssistente({
    pagina: `Lezione di teoria: ${t.titolo} (${passo + 1}/${t.passi.length}: ${p.titolo})`,
    fen: posizioni[n].fen,
    fatti: [{ domanda: 'Spiegami questo passo', testo: p.testo }],
  })

  const frecce: Forma[] = n === 0 ? (p.frecce ?? []).map(([a, b]) => ({ orig: a, dest: b, brush: 'green' })) : []
  const mosseSan = posizioni.slice(1).map((x) => x.san)
  const orientamento = new Chess(t.passi[0].fen).turn() === 'w' ? 'white' : 'black'

  return (
    <>
      <div className="mb-5">
        <Link to="/impara" className="inline-flex items-center gap-1 text-sm text-mut hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> Impara
        </Link>
        <h1 className="mt-1 text-[clamp(26px,3.5vw,36px)] leading-tight font-extrabold">{t.titolo}</h1>
        <p className="text-mut">{t.sottotitolo}</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto grid w-full max-w-[min(100%,calc(100dvh-300px),600px)] gap-2">
          <Scacchiera fen={posizioni[n].fen} orientamento={orientamento} ultimaMossa={posizioni[n].ultima} frecceAuto={frecce} etichetta={p.titolo} />
          {posizioni.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <Bottone piccolo onClick={() => setVa(!va)} aria-label={va ? 'Ferma' : 'Riproduci'}>
                {va ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              </Bottone>
              <Bottone piccolo variante="trasparente" onClick={() => (setN(0), setVa(true))}>
                <RotateCcw aria-hidden="true" /> Da capo
              </Bottone>
              <Bottone piccolo variante="trasparente" disabled={n === 0} onClick={() => (setVa(false), setN(n - 1))} aria-label="Mossa precedente">
                <ArrowLeft aria-hidden="true" />
              </Bottone>
              <Bottone piccolo variante="trasparente" disabled={n === posizioni.length - 1} onClick={() => (setVa(false), setN(n + 1))} aria-label="Mossa successiva">
                <ArrowRight aria-hidden="true" />
              </Bottone>
            </div>
          )}
        </div>
        <Card className="grid content-start gap-4">
          <p className="text-[12px] font-semibold tracking-wide text-mut uppercase">
            Passo {passo + 1} di {t.passi.length}
          </p>
          <h2 className="text-[22px] leading-snug font-bold">{p.titolo}</h2>
          <p className="text-[17px] leading-relaxed">{p.testo}</p>
          {mosseSan.length > 0 && (
            <p className="rounded-xl bg-s2 p-3 font-mono text-[14px] leading-relaxed">
              {mosseSan.map((m, i) => (
                <span key={i} className={i + 1 === n ? 'rounded bg-[var(--acct)] px-1 text-acc-ink' : 'px-1'}>
                  {m}{' '}
                </span>
              ))}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Bottone disabled={passo === 0} onClick={() => setPasso(passo - 1)}>
              <ArrowLeft aria-hidden="true" /> Indietro
            </Bottone>
            {passo < t.passi.length - 1 ? (
              <Bottone variante="primario" onClick={() => setPasso(passo + 1)}>
                Avanti <ArrowRight aria-hidden="true" />
              </Bottone>
            ) : t.pratica ? (
              <Link to={`/gioca?fen=${encodeURIComponent(t.pratica.fen)}`} className={classiBottone('primario')}>
                <Swords aria-hidden="true" /> Allenati contro Stockfish
              </Link>
            ) : (
              <Link to="/impara" className={classiBottone('primario')}>
                Lezione finita <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
          {t.pratica && passo === t.passi.length - 1 && <p className="text-sm text-mut">{t.pratica.testo} Scegli il livello più alto: Stockfish difende al meglio.</p>}
        </Card>
      </div>
    </>
  )
}
