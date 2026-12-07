import { Chess } from 'chess.js'
import clsx from 'clsx'
import { Maximize2, RefreshCw, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Scacchiera, type PezzoPromozione } from '../components/board/Scacchiera'
import { ControlliMosse, ListaMosse } from '../components/board/ListaMosse'
import { StrumentiDisegno } from '../components/board/StrumentiDisegno'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { suona, suonoMossa } from '../lib/audio/suoni'
import type { Forma, Pennello } from '../lib/chess/disegno'
import { useInterfaccia } from '../store/interfaccia'
import { useTastiMosse } from '../hooks/useTastiMosse'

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

  const fen = indice === 0 ? partenza : storia[indice - 1].fen
  const ultima = indice > 0 ? storia[indice - 1] : undefined
  const stato = useMemo(() => descriviStato(fen), [fen])
  const sfasamento = useMemo(() => (new Chess(partenza).turn() === 'b' ? 1 : 0), [partenza])
  // Da una FEN il numero di mossa può non essere 1
  const numeroIniziale = useMemo(() => Number(partenza.split(' ')[5]) || 1, [partenza])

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

  useTastiMosse(indice, storia.length, vai)

  return (
    <>
      {!concentrazione && (
        <IntestazionePagina
          titolo="Scacchiera libera"
          sottotitolo="Prova idee, ricostruisci posizioni e disegna frecce per calcolare."
        />
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className={clsx('mx-auto grid w-full gap-3', concentrazione ? 'max-w-[min(100%,calc(100dvh-140px))]' : 'max-w-[min(100%,calc(100dvh-290px),720px)] xl:max-w-[min(100%,calc(100dvh-200px),720px)]')}>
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
          <div className="xl:hidden">
            <ControlliMosse indice={indice} totale={storia.length} onVai={vai} />
          </div>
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
            <ListaMosse
              mosse={storia.map((m) => m.san)}
              indice={indice}
              onVai={vai}
              primaNero={sfasamento === 1}
              numeroIniziale={numeroIniziale}
              vuota="Muovi un pezzo per iniziare. Le mosse appariranno qui."
              className="max-h-64"
            />
            <div className="mt-3 hidden xl:block">
              <ControlliMosse indice={indice} totale={storia.length} onVai={vai} />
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
