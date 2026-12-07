import { Chess } from 'chess.js'
import clsx from 'clsx'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Maximize2, RefreshCw, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Scacchiera, type PezzoPromozione } from '../components/board/Scacchiera'
import { StrumentiDisegno } from '../components/board/StrumentiDisegno'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { suona, suonoMossa } from '../lib/audio/suoni'
import type { Forma, Pennello } from '../lib/chess/disegno'
import { sanItaliano } from '../lib/chess/notazione'
import { useInterfaccia } from '../store/interfaccia'

const INIZIALE = new Chess().fen()

interface Semimossa {
  san: string
  fen: string
  da: string
  a: string
}

/**
 * Scacchiera libera: si giocano mosse per entrambi i colori, si torna indietro,
 * si disegnano frecce e si può partire da una FEN qualsiasi.
 * Nella Fase 3 qui arriverà anche la valutazione di Stockfish.
 */
export default function ScacchieraLibera() {
  const [partenza, setPartenza] = useState(INIZIALE)
  const [storia, setStoria] = useState<Semimossa[]>([])
  const [indice, setIndice] = useState(0) // numero di semimosse mostrate
  const [orientamento, setOrientamento] = useState<'white' | 'black'>('white')
  const [forme, setForme] = useState<Forma[]>([])
  const [disegno, setDisegno] = useState(false)
  const [pennello, setPennello] = useState<Pennello>('green')
  const [testoFen, setTestoFen] = useState('')
  const [erroreFen, setErroreFen] = useState('')
  const { concentrazione, setConcentrazione } = useInterfaccia()
  const listaRef = useRef<HTMLOListElement>(null)

  const fen = indice === 0 ? partenza : storia[indice - 1].fen
  const ultima = indice > 0 ? storia[indice - 1] : undefined
  const stato = useMemo(() => descriviStato(fen), [fen])
  const sfasamento = useMemo(() => (new Chess(partenza).turn() === 'b' ? 1 : 0), [partenza])

  function mossa(da: string, a: string, promozione?: PezzoPromozione) {
    const chess = new Chess(fen)
    const m = chess.move({ from: da, to: a, promotion: promozione ?? 'q' })
    const nuova = { san: m.san, fen: chess.fen(), da, a }
    setStoria([...storia.slice(0, indice), nuova])
    setIndice(indice + 1)
    setForme([])
    suonoMossa(m.san)
    if (chess.isGameOver()) setTimeout(() => suona('giusto'), 250)
  }

  function vai(i: number) {
    setIndice(Math.max(0, Math.min(storia.length, i)))
    setForme([])
  }

  function caricaFen() {
    const f = testoFen.trim()
    try {
      new Chess(f)
    } catch {
      setErroreFen('Questa FEN non è valida. Controlla di averla copiata tutta.')
      return
    }
    setPartenza(f)
    setStoria([])
    setIndice(0)
    setForme([])
    setErroreFen('')
    setTestoFen('')
  }

  // Frecce della tastiera per scorrere le mosse (su computer e iPad con tastiera)
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowLeft') vai(indice - 1)
      else if (e.key === 'ArrowRight') vai(indice + 1)
      else if (e.key === 'Home') vai(0)
      else if (e.key === 'End') vai(storia.length)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  })

  useEffect(() => {
    listaRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [indice])

  return (
    <>
      {!concentrazione && (
        <IntestazionePagina
          titolo="Scacchiera libera"
          sottotitolo="Prova idee, ricostruisci posizioni e disegna frecce per calcolare."
        />
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className={clsx('mx-auto grid w-full gap-3', concentrazione ? 'max-w-[min(100%,calc(100dvh-140px))]' : 'max-w-[min(100%,calc(100dvh-200px),720px)]')}>
          <Scacchiera
            fen={fen}
            orientamento={orientamento}
            mobile="turno"
            ultimaMossa={ultima ? [ultima.da, ultima.a] : undefined}
            onMossa={mossa}
            forme={forme}
            onForme={setForme}
            disegno={disegno}
            pennello={pennello}
            etichetta={`Scacchiera: ${stato}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StrumentiDisegno
              attivo={disegno}
              onAttiva={setDisegno}
              pennello={pennello}
              onPennello={setPennello}
              onCancella={() => setForme([])}
              numeroForme={forme.length}
            />
            <div className="flex gap-1">
              <Bottone variante="trasparente" piccolo aria-label="Gira la scacchiera" onClick={() => setOrientamento(orientamento === 'white' ? 'black' : 'white')}>
                <RefreshCw aria-hidden="true" />
              </Bottone>
              <Bottone variante="trasparente" piccolo aria-label={concentrazione ? 'Esci dalla concentrazione' : 'Modalità concentrazione'} onClick={() => setConcentrazione(!concentrazione)}>
                <Maximize2 aria-hidden="true" />
              </Bottone>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Mosse</h2>
              <span className="text-[13px] text-mut" aria-live="polite">{stato}</span>
            </div>
            {storia.length === 0 ? (
              <p className="py-6 text-center text-sm text-mut">Muovi un pezzo per iniziare. Le mosse appariranno qui.</p>
            ) : (
              <ol ref={listaRef} className="grid max-h-64 grid-cols-[2.5em_1fr_1fr] gap-x-1 gap-y-0.5 overflow-y-auto text-[15px]" aria-label="Lista delle mosse">
                {storia.map((m, i) => {
                  // Se la posizione di partenza ha il Nero al tratto, la prima mossa va nella colonna di destra
                  const p = i + sfasamento
                  return (
                    <li key={i} className="contents">
                      {(p % 2 === 0 || i === 0) && (
                        <span className="py-1 font-titolo text-mut tabular-nums">{Math.floor(p / 2) + 1}.</span>
                      )}
                      {i === 0 && sfasamento === 1 && <span className="py-1 text-mut">…</span>}
                      <button
                        type="button"
                        onClick={() => vai(i + 1)}
                        aria-current={indice === i + 1}
                        className={clsx('rounded-md px-2 py-1 text-left font-medium', indice === i + 1 ? 'bg-acc text-acc-ink' : 'hover:bg-s2')}
                      >
                        {sanItaliano(m.san)}
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              <Bottone piccolo aria-label="Inizio" onClick={() => vai(0)} disabled={indice === 0}><ChevronFirst aria-hidden="true" /></Bottone>
              <Bottone piccolo aria-label="Mossa precedente" onClick={() => vai(indice - 1)} disabled={indice === 0}><ChevronLeft aria-hidden="true" /></Bottone>
              <Bottone piccolo aria-label="Mossa successiva" onClick={() => vai(indice + 1)} disabled={indice === storia.length}><ChevronRight aria-hidden="true" /></Bottone>
              <Bottone piccolo aria-label="Fine" onClick={() => vai(storia.length)} disabled={indice === storia.length}><ChevronLast aria-hidden="true" /></Bottone>
            </div>
          </Card>

          {!concentrazione && (
            <Card className="p-4">
              <h2 className="mb-2 text-[17px] font-bold">Posizione</h2>
              <label className="text-[13px] font-medium text-mut" htmlFor="fen">Incolla una FEN</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="fen"
                  value={testoFen}
                  onChange={(e) => setTestoFen(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && caricaFen()}
                  placeholder="rnbqkbnr/pppppppp/8/…"
                  className="min-h-11 w-full rounded-xl border border-line bg-s2 px-3 text-sm"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <Bottone onClick={caricaFen} disabled={!testoFen.trim()}>Carica</Bottone>
              </div>
              {erroreFen && <p role="alert" className="mt-2 text-sm text-blun">{erroreFen}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Bottone piccolo onClick={() => navigator.clipboard?.writeText(fen)}>Copia FEN</Bottone>
                <Bottone piccolo onClick={() => { setPartenza(INIZIALE); setStoria([]); setIndice(0); setForme([]) }}>
                  <RotateCcw aria-hidden="true" /> Nuova partita
                </Bottone>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

function descriviStato(fen: string): string {
  const c = new Chess(fen)
  const turno = c.turn() === 'w' ? 'Bianco' : 'Nero'
  if (c.isCheckmate()) return `Scacco matto: vince il ${turno === 'Bianco' ? 'Nero' : 'Bianco'}`
  if (c.isStalemate()) return 'Stallo: patta'
  if (c.isDraw()) return 'Patta'
  return `Muove il ${turno}${c.inCheck() ? ' (scacco)' : ''}`
}
