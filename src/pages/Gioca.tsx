import { Chess } from 'chess.js'
import clsx from 'clsx'
import { Flag, RefreshCw, Swords, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ListaMosse } from '../components/board/ListaMosse'
import { Scacchiera, type PezzoPromozione } from '../components/board/Scacchiera'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { db, type Partita } from '../db/db'
import { motoreInterattivo } from '../hooks/useMotoreLive'
import { suona, suonoMossa } from '../lib/audio/suoni'
import { hashTesto } from '../lib/import/pgn'
import { useCodaAnalisi } from '../store/codaAnalisi'
import { useImpostazioni } from '../store/impostazioni'
import { useAssistente, useContestoAssistente } from '../store/assistente'
import { minacce } from '../lib/assistente/conoscenza'
import { sanItaliano } from '../lib/chess/notazione'
import { percorsoPartita } from '../components/partite/RigaPartita'

type Livello = 'facile' | 'medio' | 'forte' | 'massimo'

/** Livelli: Skill Level di Stockfish più un limite di profondità o di tempo. */
export const LIVELLI: Record<Livello, { nome: string; livello: number; profondita?: number; tempo?: number; descrizione: string }> = {
  facile: { nome: 'Facile', livello: 0, profondita: 2, descrizione: 'Commette errori: ideale per provare idee.' },
  medio: { nome: 'Medio', livello: 5, profondita: 6, descrizione: 'Gioca in modo solido ma non perfetto.' },
  forte: { nome: 'Forte', livello: 12, profondita: 10, descrizione: 'Un avversario impegnativo.' },
  massimo: { nome: 'Massimo', livello: 20, tempo: 1200, descrizione: 'Stockfish a piena forza.' },
}

interface Impostazione {
  livello: Livello
  colore: 'w' | 'b'
  fen: string
}

/** Partita contro Stockfish, dalla posizione iniziale o da una posizione della revisione. */
export default function Gioca() {
  const [params] = useSearchParams()
  const fenParametro = params.get('fen')
  const fenIniziale = useMemo(() => {
    try {
      return fenParametro ? new Chess(fenParametro).fen() : new Chess().fen()
    } catch {
      return new Chess().fen()
    }
  }, [fenParametro])
  const [partita, setPartita] = useState<Impostazione | null>(null)
  const coloreParametro = params.get('colore')
  const daPuzzle = params.get('da') === 'puzzle'

  return partita ? (
    <PartitaControMotore key={`${partita.fen}${partita.colore}${partita.livello}`} imp={partita} onNuova={() => setPartita(null)} />
  ) : (
    <Preparazione fen={fenIniziale} daPosizione={!!fenParametro} daPuzzle={daPuzzle} coloreIniziale={coloreParametro === 'w' || coloreParametro === 'b' ? coloreParametro : undefined} onInizia={setPartita} />
  )
}

function Preparazione({
  fen,
  daPosizione,
  daPuzzle,
  coloreIniziale,
  onInizia,
}: {
  fen: string
  daPosizione: boolean
  daPuzzle?: boolean
  coloreIniziale?: 'w' | 'b'
  onInizia: (i: Impostazione) => void
}) {
  const [livello, setLivello] = useState<Livello>('medio')
  const turno = fen.split(' ')[1] as 'w' | 'b'
  const [colore, setColore] = useState<'w' | 'b' | 'caso'>(coloreIniziale ?? (daPosizione ? turno : 'w'))
  return (
    <>
      <IntestazionePagina titolo="Gioca contro Stockfish" sottotitolo={
          daPuzzle
            ? 'Continua dalla fine del puzzle: porta a casa il vantaggio. La sessione di puzzle ti aspetta nella pagina Puzzle.'
            : daPosizione
              ? 'Continua la partita dalla posizione della variante.'
              : 'Una partita di allenamento: poi potrai rivederla.'
        } />
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[520px]">
          <Scacchiera fen={fen} orientamento={colore === 'b' ? 'black' : 'white'} etichetta="Posizione di partenza" />
        </div>
        <Card className="grid gap-4">
          <div>
            <p className="mb-1.5 font-medium">Livello</p>
            <Segmentato etichetta="Livello" valore={livello} onCambia={setLivello} opzioni={Object.entries(LIVELLI).map(([k, v]) => ({ valore: k as Livello, etichetta: v.nome }))} />
            <p className="mt-1.5 text-[13px] text-mut">{LIVELLI[livello].descrizione}</p>
          </div>
          <div>
            <p className="mb-1.5 font-medium">Giochi col</p>
            <Segmentato
              etichetta="Il tuo colore"
              valore={colore}
              onCambia={setColore}
              opzioni={[
                { valore: 'w', etichetta: 'Bianco' },
                { valore: 'b', etichetta: 'Nero' },
                { valore: 'caso', etichetta: 'A caso' },
              ]}
            />
          </div>
          <div>
            <Bottone variante="primario" onClick={() => onInizia({ livello, fen, colore: colore === 'caso' ? (Math.random() < 0.5 ? 'w' : 'b') : colore })}>
              <Swords aria-hidden="true" /> Inizia
            </Bottone>
          </div>
        </Card>
      </div>
    </>
  )
}

interface Semimossa {
  san: string
  fen: string
  da: string
  a: string
}

function PartitaControMotore({ imp, onNuova }: { imp: Impostazione; onNuova: () => void }) {
  const navigate = useNavigate()
  const username = useImpostazioni((s) => s.usernameChessCom) || 'Tu'
  const aggiungiAnalisi = useCodaAnalisi((s) => s.aggiungi)
  const [storia, setStoria] = useState<Semimossa[]>([])
  const [pensa, setPensa] = useState(false)
  const [abbandonata, setAbbandonata] = useState(false)
  const [orientamento, setOrientamento] = useState<'white' | 'black'>(imp.colore === 'w' ? 'white' : 'black')
  const generazione = useRef(0)

  const fen = storia.length ? storia[storia.length - 1].fen : imp.fen
  const chess = useMemo(() => new Chess(fen), [fen])
  const finita = chess.isGameOver() || abbandonata
  const tocca = chess.turn() === imp.colore

  // Turno del motore
  useEffect(() => {
    if (finita || tocca) return
    const gen = ++generazione.current
    setPensa(true)
    const lv = LIVELLI[imp.livello]
    const inizio = Date.now()
    motoreInterattivo()
      .cerca(fen, { livello: lv.livello, profondita: lv.profondita, tempo: lv.tempo, multipv: 1 })
      .then(async (r) => {
        // Una piccola pausa: una risposta istantanea mette fretta
        await new Promise((ok) => setTimeout(ok, Math.max(0, 400 - (Date.now() - inizio))))
        if (gen !== generazione.current || !r.mossa) return
        const c = new Chess(fen)
        const m = c.move({ from: r.mossa.slice(0, 2), to: r.mossa.slice(2, 4), promotion: r.mossa[4] })
        suonoMossa(m.san)
        setStoria((s) => [...s, { san: m.san, fen: c.fen(), da: m.from, a: m.to }])
      })
      .finally(() => gen === generazione.current && setPensa(false))
  }, [fen, finita, tocca, imp.livello])

  useEffect(() => () => void (generazione.current++), [])

  // Franci guarda la partita: quando tocca a te ti avvisa delle minacce più gravi
  useContestoAssistente({
    pagina: `Partita di allenamento contro Stockfish (livello ${LIVELLI[imp.livello].nome.toLowerCase()})`,
    fen,
    mioColore: imp.colore,
    mosse: storia.map((m, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${sanItaliano(m.san)}`).join(' '),
  })
  useEffect(() => {
    if (finita || !tocca || !storia.length) return
    const t = setTimeout(() => {
      const gravi = minacce(fen).filter((f) => /matto|forchetta|nessuno lo difende/.test(f) && !/(il|un) pedone/i.test(f))
      if (gravi.length) useAssistente.getState().dici(gravi[0])
    }, 600)
    return () => clearTimeout(t)
  }, [fen, finita, tocca, storia.length])

  function muovi(da: string, a: string, promozione?: PezzoPromozione) {
    const c = new Chess(fen)
    const m = c.move({ from: da, to: a, promotion: promozione ?? 'q' })
    suonoMossa(m.san)
    setStoria([...storia, { san: m.san, fen: c.fen(), da: m.from, a: m.to }])
    if (c.isGameOver()) setTimeout(() => suona(c.isCheckmate() ? 'giusto' : 'mossa'), 250)
  }

  function annulla() {
    generazione.current++
    setPensa(false)
    // Tolgo la mia ultima mossa e la risposta del motore
    let n = storia.length
    const turnoDopo = (k: number) => new Chess(k ? storia[k - 1].fen : imp.fen).turn()
    do n--
    while (n > 0 && turnoDopo(n) !== imp.colore)
    setStoria(storia.slice(0, Math.max(0, n)))
  }

  const esito = (() => {
    if (abbandonata) return { testo: 'Hai abbandonato', risultato: imp.colore === 'w' ? '0-1' : '1-0' }
    if (chess.isCheckmate()) {
      const vinto = chess.turn() !== imp.colore
      return { testo: vinto ? 'Scacco matto: hai vinto!' : 'Scacco matto: ha vinto Stockfish', risultato: chess.turn() === 'w' ? '0-1' : '1-0' }
    }
    if (chess.isDraw() || chess.isStalemate()) return { testo: chess.isStalemate() ? 'Stallo: patta' : 'Patta', risultato: '1/2-1/2' }
    return null
  })()

  async function salvaERivedi() {
    const c = new Chess(imp.fen)
    const iniziale = imp.fen !== new Chess().fen()
    for (const s of storia) c.move(s.san)
    const avversario = `Stockfish (${LIVELLI[imp.livello].nome})`
    const ora = Date.now()
    const data = new Date(ora)
    c.setHeader('Event', 'Allenamento contro Stockfish')
    c.setHeader('Date', `${data.getFullYear()}.${String(data.getMonth() + 1).padStart(2, '0')}.${String(data.getDate()).padStart(2, '0')}`)
    c.setHeader('White', imp.colore === 'w' ? username : avversario)
    c.setHeader('Black', imp.colore === 'b' ? username : avversario)
    c.setHeader('Result', esito?.risultato ?? '*')
    if (iniziale) {
      c.setHeader('SetUp', '1')
      c.setHeader('FEN', imp.fen)
    }
    const pgn = c.pgn()
    const vinta = esito?.risultato === (imp.colore === 'w' ? '1-0' : '0-1')
    const p: Partita = {
      id: `motore:${hashTesto(pgn + ora)}`,
      fonte: 'motore',
      pgn,
      data: ora,
      cadenza: 'rapid',
      valutata: false,
      colore: imp.colore,
      bianco: imp.colore === 'w' ? username : avversario,
      nero: imp.colore === 'b' ? username : avversario,
      avversario,
      risultato: esito?.risultato === '1/2-1/2' ? 'patta' : !esito ? 'sconosciuto' : vinta ? 'vinta' : 'persa',
      esito: esito?.risultato ?? '*',
      motivo: abbandonata ? 'per abbandono' : chess.isCheckmate() ? 'scacco matto' : chess.isStalemate() ? 'per stallo' : undefined,
      semimosse: storia.length,
      importata: ora,
      analizzata: 0,
    }
    await db.partite.put(p)
    aggiungiAnalisi([p.id], true)
    navigate(percorsoPartita(p.id))
  }

  const ultima = storia[storia.length - 1]
  return (
    <>
      <IntestazionePagina titolo="Contro Stockfish" sottotitolo={`Livello ${LIVELLI[imp.livello].nome.toLowerCase()} · giochi col ${imp.colore === 'w' ? 'Bianco' : 'Nero'}`} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="mx-auto grid w-full max-w-[min(100%,calc(100dvh-290px),720px)] gap-3 lg:max-w-[min(100%,calc(100dvh-200px),720px)]">
          <p className={clsx('text-sm font-medium', pensa ? 'text-ink' : 'text-mut')} aria-live="polite">
            {esito ? esito.testo : pensa ? 'Stockfish sta pensando…' : tocca ? 'Tocca a te' : ''}
          </p>
          <Scacchiera
            fen={fen}
            orientamento={orientamento}
            mobile={finita || pensa ? 'nessuno' : imp.colore === 'w' ? 'white' : 'black'}
            onMossa={muovi}
            ultimaMossa={ultima ? [ultima.da, ultima.a] : undefined}
            etichetta="Partita contro Stockfish"
          />
          <div className="flex flex-wrap gap-2">
            <Bottone piccolo onClick={annulla} disabled={storia.length === 0 || !!esito}>
              <Undo2 aria-hidden="true" /> Annulla mossa
            </Bottone>
            <Bottone piccolo variante="trasparente" onClick={() => setAbbandonata(true)} disabled={finita || storia.length === 0}>
              <Flag aria-hidden="true" /> Abbandona
            </Bottone>
            <Bottone piccolo variante="trasparente" aria-label="Gira la scacchiera" onClick={() => setOrientamento(orientamento === 'white' ? 'black' : 'white')}>
              <RefreshCw aria-hidden="true" />
            </Bottone>
          </div>
        </div>
        <div className="grid gap-4">
          {esito && (
            <Card className="grid gap-3 p-4">
              <h2 className="text-[20px] font-extrabold">{esito.testo}</h2>
              <div className="flex flex-wrap gap-2">
                <Bottone variante="primario" onClick={salvaERivedi}>
                  Salva e rivedi
                </Bottone>
                <Bottone onClick={onNuova}>Nuova partita</Bottone>
              </div>
            </Card>
          )}
          <Card className="p-4">
            <h2 className="mb-2 font-bold">Mosse</h2>
            <ListaMosse
              mosse={storia.map((s) => s.san)}
              indice={storia.length}
              onVai={() => {}}
              primaNero={imp.fen.split(' ')[1] === 'b'}
              numeroIniziale={Number(imp.fen.split(' ')[5]) || 1}
              vuota={tocca ? 'Fai la prima mossa.' : 'Stockfish apre la partita…'}
              className="max-h-72"
            />
            {!esito && storia.length > 0 && (
              <Bottone piccolo variante="trasparente" className="mt-3" onClick={salvaERivedi}>
                Interrompi e rivedi
              </Bottone>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
