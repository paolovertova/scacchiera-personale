import { Chess, type Move } from 'chess.js'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ExternalLink, Maximize2, RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ControlliMosse, ListaMosse } from '../components/board/ListaMosse'
import { Scacchiera } from '../components/board/Scacchiera'
import { StrumentiDisegno } from '../components/board/StrumentiDisegno'
import { PuntoColore } from '../components/partite/RigaPartita'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { StatoVuoto } from '../components/ui/StatoVuoto'
import { db, type Partita as TPartita } from '../db/db'
import { useTastiMosse } from '../hooks/useTastiMosse'
import { suonoMossa } from '../lib/audio/suoni'
import type { Forma, Pennello } from '../lib/chess/disegno'
import { risultatoPerMe } from '../lib/import/pgn'
import { descriviCadenza, formattaData, formattaOrologio, fraseFinale, orologiAl } from '../lib/partite/formato'
import { useInterfaccia } from '../store/interfaccia'

/** Visualizzatore di una partita importata. Dalla Fase 3 diventerà la revisione con Stockfish. */
export default function Partita() {
  const { id = '' } = useParams()
  const partita = useLiveQuery(async () => (await db.partite.get(id)) ?? null, [id])

  if (partita === undefined) return <p className="py-10 text-center text-mut">Caricamento…</p>
  if (partita === null)
    return (
      <StatoVuoto
        titolo="Partita non trovata"
        testo="Forse è stata eliminata."
        azione={<Link to="/partite" className={classiBottone('primario')}>Torna alle partite</Link>}
      />
    )
  return <Visualizzatore key={partita.id} partita={partita} />
}

function Visualizzatore({ partita }: { partita: TPartita }) {
  const navigate = useNavigate()
  const { concentrazione, setConcentrazione } = useInterfaccia()
  const [indice, setIndice] = useState(0)
  const [orientamento, setOrientamento] = useState<'white' | 'black'>(partita.colore === 'b' ? 'black' : 'white')
  const [forme, setForme] = useState<Forma[]>([])
  const [disegno, setDisegno] = useState(false)
  const [pennello, setPennello] = useState<Pennello>('green')

  const { mosse, fenIniziale } = useMemo(() => {
    const c = new Chess()
    c.loadPgn(partita.pgn)
    const mosse: Move[] = c.history({ verbose: true })
    return { mosse, fenIniziale: mosse[0]?.before ?? c.fen() }
  }, [partita.pgn])

  const vai = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(mosse.length, i))
      // Suono solo andando avanti di una mossa, come sulla scacchiera vera
      if (n === indice + 1) suonoMossa(mosse[n - 1].san)
      setIndice(n)
      setForme([])
    },
    [indice, mosse],
  )
  useTastiMosse(indice, mosse.length, vai)

  const fen = indice === 0 ? fenIniziale : mosse[indice - 1].after
  const ultima = indice > 0 ? mosse[indice - 1] : undefined
  const orologi = orologiAl(partita.orologio, indice, partita.tempoBase)
  const turno = new Chess(fen).turn()
  const primaNero = fenIniziale.split(' ')[1] === 'b'

  // In alto il giocatore del colore che sta sopra la scacchiera
  const sopra: 'w' | 'b' = orientamento === 'white' ? 'b' : 'w'
  const giocatore = (c: 'w' | 'b') => ({
    nome: c === 'w' ? partita.bianco : partita.nero,
    elo: c === 'w' ? partita.eloBianco : partita.eloNero,
    tempo: orologi[c],
    io: partita.colore === c,
    alTratto: turno === c && indice < mosse.length,
    colore: c,
  })

  async function elimina() {
    if (!window.confirm('Eliminare questa partita? Potrai reimportarla in seguito.')) return
    await db.transaction('rw', db.partite, db.analisi, db.puzzle, async () => {
      await db.partite.delete(partita.id)
      await db.analisi.delete(partita.id)
      await db.puzzle.where('partitaId').equals(partita.id).delete()
    })
    navigate('/partite')
  }

  return (
    <>
      {!concentrazione && (
        <div className="mb-4 flex items-center gap-2">
          <Link to="/partite" className={classiBottone('trasparente', true)} aria-label="Torna alle partite">
            <ArrowLeft aria-hidden="true" /> Partite
          </Link>
        </div>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className={clsx('mx-auto grid w-full gap-2', concentrazione ? 'max-w-[min(100%,calc(100dvh-210px))]' : 'max-w-[min(100%,calc(100dvh-340px),720px)] xl:max-w-[min(100%,calc(100dvh-250px),720px)]')}>
          <BarraGiocatore {...giocatore(sopra)} />
          <Scacchiera
            fen={fen}
            orientamento={orientamento}
            ultimaMossa={ultima ? [ultima.from, ultima.to] : undefined}
            forme={forme}
            onForme={setForme}
            disegno={disegno}
            pennello={pennello}
            etichetta={`Posizione dopo ${indice} semimosse`}
          />
          <BarraGiocatore {...giocatore(sopra === 'w' ? 'b' : 'w')} />
          {/* Su schermi stretti i comandi stanno subito sotto la scacchiera */}
          <div className={concentrazione ? '' : 'xl:hidden'}>
            <ControlliMosse indice={indice} totale={mosse.length} onVai={vai} />
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <StrumentiDisegno attivo={disegno} onAttiva={setDisegno} pennello={pennello} onPennello={setPennello} onCancella={() => setForme([])} numeroForme={forme.length} />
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

        {!concentrazione && (
          <div className="grid gap-4">
            <Card className="p-4">
              <Titolo partita={partita} />
              <ListaMosse mosse={mosse.map((m) => m.san)} indice={indice} onVai={vai} primaNero={primaNero} className="mt-3 max-h-72" />
              <div className="mt-3 hidden xl:block">
                <ControlliMosse indice={indice} totale={mosse.length} onVai={vai} />
              </div>
            </Card>

            {!partita.colore && <SceltaColore partita={partita} />}

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-s2 text-acct">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-bold">Revisione con Stockfish</h2>
                  <p className="text-[13px] text-mut">Errori, mossa migliore e varianti: in arrivo con la Fase 3.</p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <h2 className="mb-2 font-bold">Dettagli</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-mut">Data</dt>
                <dd className="first-letter:uppercase">{formattaData(partita.data, true)}</dd>
                <dt className="text-mut">Cadenza</dt>
                <dd>
                  {descriviCadenza(partita)} · {partita.valutata ? 'valutata' : 'amichevole'}
                </dd>
                {partita.apertura && (
                  <>
                    <dt className="text-mut">Apertura</dt>
                    <dd>
                      {partita.apertura}
                      {partita.eco && <span className="text-mut"> ({partita.eco})</span>}
                    </dd>
                  </>
                )}
                <dt className="text-mut">Mosse</dt>
                <dd>{Math.ceil(partita.semimosse / 2)}</dd>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {partita.link && (
                  <a href={partita.link} target="_blank" rel="noopener noreferrer" className={classiBottone('normale', true)}>
                    <ExternalLink aria-hidden="true" /> Apri su {partita.fonte === 'lichess' ? 'Lichess' : 'Chess.com'}
                  </a>
                )}
                <Bottone piccolo variante="trasparente" onClick={elimina} className="text-blun">
                  <Trash2 aria-hidden="true" /> Elimina
                </Bottone>
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  )
}

function Titolo({ partita }: { partita: TPartita }) {
  const colore = partita.risultato === 'vinta' ? 'text-best' : partita.risultato === 'persa' ? 'text-blun' : ''
  return (
    <div>
      <h1 className={clsx('text-[22px] font-extrabold', colore)}>{fraseFinale(partita)}</h1>
      <p className="text-sm text-mut">
        contro {partita.avversario} · {formattaData(partita.data)}
      </p>
    </div>
  )
}

function BarraGiocatore({ nome, elo, tempo, io, alTratto, colore }: { nome: string; elo?: number; tempo?: number; io: boolean; alTratto: boolean; colore: 'w' | 'b' }) {
  return (
    <div className="flex items-center justify-between gap-3 px-0.5">
      <span className="flex min-w-0 items-center gap-2">
        <PuntoColore colore={colore} />
        <span className="truncate font-semibold">{nome}</span>
        {elo && <span className="text-sm text-mut">({elo})</span>}
        {io && <span className="rounded-md bg-s2 px-1.5 py-0.5 text-[11px] font-semibold text-mut">TU</span>}
      </span>
      {tempo !== undefined && (
        <span
          className={clsx(
            'rounded-lg px-2.5 py-1 font-titolo text-[15px] font-bold tabular-nums',
            alTratto ? 'bg-ink text-bg' : 'bg-s2 text-mut',
            tempo < 20 && alTratto && 'bg-blun text-white',
          )}
          aria-label={`Tempo rimasto ${formattaOrologio(tempo)}`}
        >
          {formattaOrologio(tempo)}
        </span>
      )}
    </div>
  )
}

/** Se lo username non compariva nel PGN, si sceglie a mano il colore. */
function SceltaColore({ partita }: { partita: TPartita }) {
  async function scegli(c: 'w' | 'b') {
    await db.partite.update(partita.id, {
      colore: c,
      avversario: c === 'w' ? partita.nero : partita.bianco,
      eloMio: c === 'w' ? partita.eloBianco : partita.eloNero,
      eloAvversario: c === 'w' ? partita.eloNero : partita.eloBianco,
      risultato: risultatoPerMe(partita.esito, c),
    })
  }
  return (
    <Card className="border-inac/50 p-4">
      <h2 className="font-bold">Con che colore giocavi?</h2>
      <p className="mb-3 text-[13px] text-mut">Non ho trovato il tuo username in questa partita. Serve per statistiche e puzzle.</p>
      <div className="flex gap-2">
        <Bottone piccolo onClick={() => scegli('w')}>
          <PuntoColore colore="w" /> {partita.bianco}
        </Bottone>
        <Bottone piccolo onClick={() => scegli('b')}>
          <PuntoColore colore="b" /> {partita.nero}
        </Bottone>
      </div>
    </Card>
  )
}
