import { Chess } from 'chess.js'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { segnaRevisione } from '../lib/piano/attivita'
import { ArrowLeft, ExternalLink, Hand, Lightbulb, Maximize2, RefreshCw, Swords, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ControlliMosse, ListaMosse } from '../components/board/ListaMosse'
import { Scacchiera, type PezzoPromozione } from '../components/board/Scacchiera'
import { BarraValutazione } from '../components/revisione/BarraValutazione'
import { GraficoValutazione } from '../components/revisione/GraficoValutazione'
import { lineaLeggibile, PannelloMossa } from '../components/revisione/PannelloMossa'
import { RiepilogoAllenatore } from '../components/revisione/RiepilogoAllenatore'
import { SimboloClasse } from '../components/revisione/SimboloClasse'
import { StatoAnalisi } from '../components/revisione/StatoAnalisi'
import { StrumentiDisegno } from '../components/board/StrumentiDisegno'
import { PuntoColore } from '../components/partite/RigaPartita'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { StatoVuoto } from '../components/ui/StatoVuoto'
import { db, type Partita as TPartita, type ValutazionePosizione } from '../db/db'
import { daValutazione, valutaFinale } from '../lib/analisi/analizza'
import { classificaPartita, SOGLIE, type MossaGiocata } from '../lib/analisi/classifica'
import { applicaLinea, mosseDaPgn } from '../lib/analisi/partita'
import { CLASSI_ERRORE, riepilogoPartita } from '../lib/analisi/riepilogo'
import { spiegaSemimossa, temiPartita } from '../lib/spiegazioni/partita'
import { creaPuzzlePartita } from '../lib/puzzle/archivio'
import { traduciApertura } from '../lib/aperture/nomi'
import { formattaValutazione, probBianco } from '../lib/analisi/valutazione'
import { numeroMossa, sanItaliano } from '../lib/chess/notazione'
import { motoreInterattivo, useMotoreLive } from '../hooks/useMotoreLive'
import { useCodaAnalisi } from '../store/codaAnalisi'
import { useTastiMosse } from '../hooks/useTastiMosse'
import { suona, suonoMossa } from '../lib/audio/suoni'
import type { Forma, Pennello } from '../lib/chess/disegno'
import { risultatoPerMe } from '../lib/import/pgn'
import { descriviCadenza, formattaData, formattaOrologio, fraseFinale, orologiAl } from '../lib/partite/formato'
import { useInterfaccia } from '../store/interfaccia'
import { useAssistente, useContestoAssistente } from '../store/assistente'
import { INFO_CLASSI } from '../lib/analisi/riepilogo'

/** Revisione della partita: analisi di Stockfish, varianti libere, Riprova e riepilogo. */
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

interface Passo {
  san: string
  uci: string
  fen: string
  da: string
  a: string
}
interface Variante {
  base: number // posizione della partita da cui parte
  passi: Passo[]
  pos: number // passi mostrati (0 = posizione base)
}
interface Riprova {
  semimossa: number // indice della mossa sbagliata
  esito: 'attesa' | 'verifico' | 'giusto' | 'sbagliato'
  fen?: string // posizione dopo il tentativo
  mossa?: string // SAN del tentativo
  ultima?: [string, string]
}

function Visualizzatore({ partita }: { partita: TPartita }) {
  const navigate = useNavigate()
  const { concentrazione, setConcentrazione } = useInterfaccia()
  // null = non ancora analizzata; undefined = sto leggendo il database
  const analisi = useLiveQuery(async () => (await db.analisi.get(partita.id)) ?? null, [partita.id])
  const inCoda = useCodaAnalisi((s) => s.coda.includes(partita.id))
  const [indice, setIndice] = useState(0)
  const [variante, setVariante] = useState<Variante | null>(null)
  const [riprova, setRiprova] = useState<Riprova | null>(null)
  const [orientamento, setOrientamento] = useState<'white' | 'black'>(partita.colore === 'b' ? 'black' : 'white')
  const [forme, setForme] = useState<Forma[]>([])
  const [disegno, setDisegno] = useState(false)
  // rivedere una partita analizzata conta per il piano d'allenamento
  const analizzata = !!analisi
  useEffect(() => {
    if (analizzata) void segnaRevisione(partita.id)
  }, [analizzata, partita.id])
  const [pennello, setPennello] = useState<Pennello>('green')

  const { mosse, fens } = useMemo(() => mosseDaPgn(partita.pgn), [partita.pgn])
  const classificate = useMemo(() => (analisi ? classificaPartita(mosse, analisi.posizioni) : null), [analisi, mosse])
  // Temi degli errori: salvati con l'analisi; per le analisi della Fase 3 si calcolano al volo
  const temi = useMemo(
    () => (analisi && classificate ? (analisi.temi ?? temiPartita(mosse, analisi.posizioni, classificate.map((c) => c.classe))) : {}),
    [analisi, classificate, mosse],
  )
  const riepilogo = useMemo(
    () => (classificate ? riepilogoPartita(mosse, classificate, fens, partita.colore, temi) : null),
    [classificate, mosse, fens, partita.colore, temi],
  )
  const probs = useMemo(() => analisi?.posizioni.map(probBianco) ?? null, [analisi])

  // Posizione mostrata
  const fenVariante = variante ? (variante.pos === 0 ? fens[variante.base] : variante.passi[variante.pos - 1].fen) : null
  const fen = riprova ? (riprova.fen ?? fens[riprova.semimossa]) : (fenVariante ?? fens[indice])
  const ultimaMossa: [string, string] | undefined = riprova
    ? riprova.ultima
    : variante
      ? variante.pos > 0
        ? [variante.passi[variante.pos - 1].da, variante.passi[variante.pos - 1].a]
        : variante.base > 0
          ? [mosse[variante.base - 1].da, mosse[variante.base - 1].a]
          : undefined
      : indice > 0
        ? [mosse[indice - 1].da, mosse[indice - 1].a]
        : undefined

  // Stockfish dal vivo: nelle varianti, e sulla partita finché non è analizzata (se non è in coda)
  const fenLive = riprova ? null : variante ? fenVariante : !analisi && !inCoda && analisi !== undefined ? fens[indice] : null
  const live = useMotoreLive(fenLive, 18)
  const valLive: ValutazionePosizione | null = live.valutazione?.linee[0]
    ? { cp: live.valutazione.linee[0].cp, mate: live.valutazione.linee[0].mate, migliore: live.valutazione.linee[0].pv[0] ?? null, linea: live.valutazione.linee[0].pv }
    : fenLive
      ? valutaFinale(fenLive)
      : null
  const valMostrata = fenLive ? valLive : analisi && !riprova ? analisi.posizioni[indice] : null

  const vaiPartita = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(mosse.length, i))
      if (n === indice + 1) suonoMossa(mosse[n - 1].san)
      setIndice(n)
      setForme([])
    },
    [indice, mosse],
  )
  const vai = useCallback(
    (i: number) => {
      if (riprova) return
      if (variante) {
        const p = Math.max(0, Math.min(variante.passi.length, i))
        if (p === variante.pos + 1) suonoMossa(variante.passi[p - 1].san)
        setVariante({ ...variante, pos: p })
        setForme([])
      } else vaiPartita(i)
    },
    [variante, riprova, vaiPartita],
  )
  const totale = variante ? variante.passi.length : mosse.length
  const posizioneCorrente = variante ? variante.pos : indice
  useTastiMosse(posizioneCorrente, totale, vai)

  function vaiAllaPartita(i: number) {
    setVariante(null)
    setRiprova(null)
    vaiPartita(i)
  }

  // Le mie mosse sbagliate, per "Errore successivo"
  const mieiErrori = useMemo(
    () => (classificate ? classificate.map((c, i) => ({ c, i })).filter(({ c, i }) => mosse[i].colore === (partita.colore ?? mosse[i].colore) && CLASSI_ERRORE.includes(c.classe)).map(({ i }) => i + 1) : []),
    [classificate, mosse, partita.colore],
  )
  const prossimoErrore = mieiErrori.find((p) => p > indice)

  function muovi(da: string, a: string, promozione?: PezzoPromozione) {
    const c = new Chess(fen)
    const m = c.move({ from: da, to: a, promotion: promozione ?? 'q' })
    const passo: Passo = { san: m.san, uci: m.from + m.to + (m.promotion ?? ''), fen: c.fen(), da: m.from, a: m.to }
    suonoMossa(m.san)
    setForme([])
    if (riprova) return verificaRiprova(passo)
    if (!variante) {
      // Se gioco proprio la mossa della partita, vado semplicemente avanti
      if (indice < mosse.length && mosse[indice].uci === passo.uci) return setIndice(indice + 1)
      return setVariante({ base: indice, passi: [passo], pos: 1 })
    }
    if (variante.passi[variante.pos]?.uci === passo.uci) return setVariante({ ...variante, pos: variante.pos + 1 })
    setVariante({ ...variante, passi: [...variante.passi.slice(0, variante.pos), passo], pos: variante.pos + 1 })
  }

  function giocaMigliore() {
    if (!analisi || indice === 0) return
    const base = indice - 1
    const passi = applicaLinea(fens[base], analisi.posizioni[base].linea, 10)
    if (passi.length) setVariante({ base, passi, pos: 1 })
  }

  function avviaRiprova() {
    if (indice === 0) return
    setVariante(null)
    setForme([])
    setRiprova({ semimossa: indice - 1, esito: 'attesa' })
  }

  async function verificaRiprova(passo: Passo) {
    if (!riprova || !classificate || !analisi) return
    const k = riprova.semimossa
    const giusto = (fen: string) => setRiprova({ semimossa: k, esito: 'giusto', fen, mossa: passo.san, ultima: [passo.da, passo.a] })
    setRiprova({ semimossa: k, esito: 'verifico', fen: passo.fen, mossa: passo.san, ultima: [passo.da, passo.a] })
    if (passo.uci === analisi.posizioni[k].migliore) {
      suona('giusto')
      return giusto(passo.fen)
    }
    // Un'altra mossa può andare bene lo stesso: la chiedo a Stockfish
    const finale = valutaFinale(passo.fen)
    const val = finale ?? daValutazione((await motoreInterattivo().cerca(passo.fen, { profondita: 14, tempo: 3000 })).valutazione)
    const mia = mosse[k].colore
    const probDopo = mia === 'w' ? probBianco(val) : 100 - probBianco(val)
    if (2 * (classificate[k].probPrima - probDopo) < SOGLIE.imprecisione) {
      suona('giusto')
      return giusto(passo.fen)
    }
    suona('sbagliato')
    setRiprova({ semimossa: k, esito: 'sbagliato', fen: passo.fen, mossa: passo.san, ultima: [passo.da, passo.a] })
    // Il pezzo torna indietro, come nei puzzle
    setTimeout(() => setRiprova((r) => (r && r.esito === 'sbagliato' && r.semimossa === k ? { semimossa: k, esito: 'sbagliato', mossa: passo.san } : r)), 650)
  }

  function mostraSoluzione() {
    if (!riprova || !analisi) return
    const base = riprova.semimossa
    setRiprova(null)
    setIndice(base + 1)
    const passi = applicaLinea(fens[base], analisi.posizioni[base].linea, 10)
    if (passi.length) setVariante({ base, passi, pos: 1 })
  }

  async function elimina() {
    if (!window.confirm('Eliminare questa partita? Potrai reimportarla in seguito.')) return
    await db.transaction('rw', db.partite, db.analisi, db.puzzle, async () => {
      await db.partite.delete(partita.id)
      await db.analisi.delete(partita.id)
      await db.puzzle.where('partitaId').equals(partita.id).delete()
    })
    navigate('/partite')
  }

  // Frecce automatiche e bollino della classe
  const frecceAuto = useMemo((): Forma[] => {
    if (riprova) return []
    if (fenLive) {
      const u = valLive?.migliore
      return u ? [{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: 'blue' }] : []
    }
    if (!classificate || indice === 0) return []
    const c = classificate[indice - 1]
    if (c.migliore && c.migliore !== mosse[indice - 1].uci && !['best', 'great', 'bril'].includes(c.classe)) {
      return [{ orig: c.migliore.slice(0, 2), dest: c.migliore.slice(2, 4), brush: 'green' }]
    }
    return []
  }, [riprova, fenLive, valLive?.migliore, classificate, indice, mosse])

  const simbolo =
    classificate && !variante && !riprova && indice > 0
      ? { casa: mosse[indice - 1].a, contenuto: <SimboloClasse classe={classificate[indice - 1].classe} /> }
      : undefined

  // Franci, l'allenatore: sa quale mossa stai guardando e perché era un errore
  const erroreCorrente =
    analisi && classificate && !variante && !riprova && indice > 0 && CLASSI_ERRORE.includes(classificate[indice - 1].classe)
      ? spiegaSemimossa(mosse, analisi.posizioni, indice - 1)
      : null
  const mossaCorrente = indice > 0 ? `${numeroMossa(indice - 1)} ${sanItaliano(mosse[indice - 1].san)}` : null
  useContestoAssistente({
    pagina: `Revisione della partita ${partita.bianco} – ${partita.nero}${mossaCorrente && !variante ? `, dopo ${mossaCorrente}` : variante ? ', in una variante' : ''}`,
    fen,
    mioColore: partita.colore ?? undefined,
    mosse: mosse
      .slice(0, variante ? variante.base : indice)
      .map((m, i) => `${i % 2 === 0 ? numeroMossa(i) + ' ' : ''}${sanItaliano(m.san)}`)
      .join(' '),
    fatti: [
      ...(classificate && indice > 0 && !variante && !riprova
        ? [{ testo: `La mossa ${mossaCorrente} è classificata come «${INFO_CLASSI[classificate[indice - 1].classe].nome}».` }]
        : []),
      ...(erroreCorrente && (erroreCorrente.frasi.length || erroreCorrente.consiglio)
        ? [{ domanda: 'Perché è un errore?', testo: [...erroreCorrente.frasi, erroreCorrente.consiglio].filter(Boolean).join(' ') }]
        : []),
    ],
  })
  // Fermandoti su un tuo errore, Franci te lo commenta (una volta per mossa)
  const giaDetti = useRef(new Set<number>())
  const dettoErrore = erroreCorrente?.frasi[0]
  useEffect(() => {
    if (!dettoErrore || !mieiErrori.includes(indice) || giaDetti.current.has(indice)) return
    const t = setTimeout(() => {
      giaDetti.current.add(indice)
      useAssistente.getState().dici(dettoErrore)
    }, 900)
    return () => clearTimeout(t)
  }, [dettoErrore, indice, mieiErrori])

  const turno = new Chess(fen).turn()
  const orologi = orologiAl(partita.orologio, variante || riprova ? (variante?.base ?? riprova!.semimossa) : indice, partita.tempoBase)
  const sopra: 'w' | 'b' = orientamento === 'white' ? 'b' : 'w'
  const giocatore = (c: 'w' | 'b') => ({
    nome: c === 'w' ? partita.bianco : partita.nero,
    elo: c === 'w' ? partita.eloBianco : partita.eloNero,
    tempo: orologi[c],
    io: partita.colore === c,
    alTratto: turno === c && indice < mosse.length && !variante,
    colore: c,
  })
  const primaNero = fens[0].split(' ')[1] === 'b'
  const coloreRiprova = riprova ? (mosse[riprova.semimossa].colore === 'w' ? 'white' : 'black') : undefined
  const testoVal = valMostrata ? formattaValutazione(valMostrata) : '…'

  const pannelli = (
    <>
      {riprova ? (
        <PannelloRiprova
          riprova={riprova}
          mossa={mosse[riprova.semimossa]}
          onSoluzione={mostraSoluzione}
          onEsci={() => {
            setRiprova(null)
            setIndice(riprova.semimossa + 1)
          }}
        />
      ) : variante ? (
        <PannelloVariante
          variante={variante}
          fens={fens}
          live={valLive}
          profondita={live.valutazione?.profondita ?? 0}
          fenCorrente={fenVariante!}
          onVai={(p) => setVariante({ ...variante, pos: p })}
          onEsci={() => setVariante(null)}
        />
      ) : analisi && classificate ? (
        <PannelloMossa
          indice={indice}
          mossa={mosse[indice - 1]}
          classificata={classificate[indice - 1]}
          prima={analisi.posizioni[indice - 1]}
          dopo={analisi.posizioni[indice]}
          spiegazione={
            indice > 0 && CLASSI_ERRORE.includes(classificate[indice - 1].classe) ? spiegaSemimossa(mosse, analisi.posizioni, indice - 1) : null
          }
          mia={indice > 0 && mosse[indice - 1].colore === partita.colore}
          onGiocaMigliore={giocaMigliore}
          onRiprova={avviaRiprova}
          onErroreSuccessivo={prossimoErrore ? () => vaiPartita(prossimoErrore) : undefined}
        />
      ) : analisi === undefined ? null : (
        <StatoAnalisi partitaId={partita.id} semimosse={partita.semimosse} />
      )}
    </>
  )

  return (
    <>
      {!concentrazione && (
        <div className="mb-4 flex items-center gap-2">
          <Link to="/partite" className={classiBottone('trasparente', true)} aria-label="Torna alle partite">
            <ArrowLeft aria-hidden="true" /> Partite
          </Link>
        </div>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className={clsx('mx-auto grid w-full gap-2', concentrazione ? 'max-w-[min(100%,calc(100dvh-200px))]' : 'max-w-[min(100%,calc(100dvh-340px),760px)] lg:max-w-[min(100%,calc(100dvh-250px),760px)]')}>
          <div className="pl-8">
            <BarraGiocatore {...giocatore(sopra)} />
          </div>
          <div className="grid grid-cols-[22px_minmax(0,1fr)] gap-2.5">
            <BarraValutazione probBianco={valMostrata ? probBianco(valMostrata) : null} testo={testoVal} girata={orientamento === 'black'} />
            <Scacchiera
              fen={fen}
              orientamento={orientamento}
              mobile={riprova ? (riprova.esito === 'attesa' || riprova.esito === 'sbagliato' ? coloreRiprova : 'nessuno') : 'turno'}
              onMossa={muovi}
              ultimaMossa={ultimaMossa}
              frecceAuto={frecceAuto}
              evidenzia={riprova?.esito === 'sbagliato' && riprova.ultima ? { [riprova.ultima[1]]: 'err' } : riprova?.esito === 'giusto' && riprova.ultima ? { [riprova.ultima[1]]: 'good' } : undefined}
              simbolo={simbolo}
              forme={forme}
              onForme={setForme}
              disegno={disegno}
              pennello={pennello}
              etichetta={variante ? 'Scacchiera: variante' : `Posizione dopo ${indice} semimosse`}
            />
          </div>
          <div className="pl-8">
            <BarraGiocatore {...giocatore(sopra === 'w' ? 'b' : 'w')} />
          </div>
          <div className={clsx('pl-8', concentrazione ? '' : 'lg:hidden')}>
            <ControlliMosse indice={posizioneCorrente} totale={totale} onVai={vai} />
          </div>
          {!riprova && (
            <div className="pl-8">
              {variante ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-s2 px-3 py-2 text-[13px]">
                  <span>
                    <span className="font-semibold">Stai provando una variante.</span> Muovi i pezzi di entrambi i colori.
                  </span>
                  <Bottone piccolo variante="primario" onClick={() => setVariante(null)}>
                    <ArrowLeft aria-hidden="true" /> Torna alla partita
                  </Bottone>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-[13px] text-mut">
                  <Hand className="size-4 shrink-0" aria-hidden="true" />
                  Vuoi provare un’altra mossa? Muovi un pezzo sulla scacchiera: Stockfish ti dice com’è.
                </p>
              )}
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 pl-8">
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
          {probs && classificate && !concentrazione && (
            <div className="mt-2 pl-8">
              <GraficoValutazione prob={probs} classi={classificate.map((c) => c.classe)} coloriMosse={mosse.map((m) => m.colore)} mioColore={partita.colore} indice={variante ? variante.base : indice} onVai={vaiAllaPartita} />
            </div>
          )}
          {concentrazione && <div className="pl-8">{pannelli}</div>}
        </div>

        {!concentrazione && (
          <div className="grid gap-4">
            {pannelli}
            <Card className="p-4">
              <Titolo partita={partita} />
              <ListaMosse
                mosse={mosse.map((m) => m.san)}
                indice={variante || riprova ? -1 : indice}
                onVai={vaiAllaPartita}
                primaNero={primaNero}
                classi={classificate?.map((c) => c.classe)}
                className="mt-3 max-h-72"
              />
              <div className="mt-3 hidden lg:block">
                <ControlliMosse indice={posizioneCorrente} totale={totale} onVai={vai} />
              </div>
            </Card>

            {!partita.colore && <SceltaColore partita={partita} />}

            {analisi && riepilogo && <RiepilogoAllenatore partita={partita} analisi={analisi} riepilogo={riepilogo} onVai={vaiAllaPartita} />}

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
                      {traduciApertura(partita.apertura)}
                      {partita.eco && <span className="text-mut"> ({partita.eco})</span>}
                    </dd>
                  </>
                )}
                <dt className="text-mut">Mosse</dt>
                <dd>{Math.ceil(partita.semimosse / 2)}</dd>
                {analisi && (
                  <>
                    <dt className="text-mut">Analisi</dt>
                    <dd>Stockfish, profondità {analisi.profondita}</dd>
                  </>
                )}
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

/** Variante libera: mosse provate sulla scacchiera, con Stockfish dal vivo. */
function PannelloVariante({
  variante,
  fens,
  live,
  profondita,
  fenCorrente,
  onVai,
  onEsci,
}: {
  variante: Variante
  fens: string[]
  live: ValutazionePosizione | null
  profondita: number
  fenCorrente: string
  onVai: (p: number) => void
  onEsci: () => void
}) {
  const fenBase = fens[variante.base]
  const nero = fenBase.split(' ')[1] === 'b'
  const numero = Number(fenBase.split(' ')[5]) || 1
  return (
    <Card className="border-acct/40 p-4" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">Variante</h2>
        <span className="rounded-lg bg-s2 px-2 py-1 font-titolo text-sm font-bold tabular-nums">{live ? formattaValutazione(live) : '…'}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {variante.passi.map((p, i) => {
          const semi = (numero - 1) * 2 + (nero ? 1 : 0) + i
          return (
            <button
              key={i}
              type="button"
              onClick={() => onVai(i + 1)}
              aria-current={variante.pos === i + 1}
              className={clsx('rounded-md px-1.5 py-0.5 text-sm font-medium', variante.pos === i + 1 ? 'bg-acc text-acc-ink' : 'bg-s2 hover:bg-s3')}
            >
              {semi % 2 === 0 || i === 0 ? `${numeroMossa(semi)} ` : ''}
              {sanItaliano(p.san)}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-sm text-mut">
        {live?.migliore ? (
          <>
            Stockfish{profondita ? ` (profondità ${profondita})` : ''}: <span className="font-mono text-[12.5px] text-ink">{lineaLeggibile(fenCorrente, live.linea, 6)}</span>
          </>
        ) : live ? (
          'Partita finita in questa variante.'
        ) : (
          'Stockfish sta pensando…'
        )}
      </p>
      <p className="mt-1 text-[13px] text-mut">Muovi i pezzi per continuare la variante.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Bottone piccolo variante="primario" onClick={onEsci}>
          <ArrowLeft aria-hidden="true" /> Torna alla partita
        </Bottone>
        <Link to={`/gioca?fen=${encodeURIComponent(fenCorrente)}`} className={classiBottone('normale', true)}>
          <Swords aria-hidden="true" /> Gioca da qui
        </Link>
      </div>
    </Card>
  )
}

/** "Riprova": trova una mossa migliore di quella giocata. */
function PannelloRiprova({ riprova, mossa, onSoluzione, onEsci }: { riprova: Riprova; mossa: MossaGiocata; onSoluzione: () => void; onEsci: () => void }) {
  const testo = {
    attesa: `Trova una mossa migliore di ${sanItaliano(mossa.san)}. Tocca un pezzo e muovi.`,
    verifico: `Controllo ${riprova.mossa ? sanItaliano(riprova.mossa) : 'la mossa'}…`,
    giusto: `Giusto! ${riprova.mossa ? sanItaliano(riprova.mossa) : ''} è un'ottima mossa.`,
    sbagliato: `${riprova.mossa ? sanItaliano(riprova.mossa) : 'Questa mossa'} non è la migliore. Riprova!`,
  }[riprova.esito]
  return (
    <Card className={clsx('p-4', riprova.esito === 'giusto' && 'border-best/60', riprova.esito === 'sbagliato' && 'border-blun/60')} aria-live="assertive">
      <h2 className="font-bold">Riprova la mossa {numeroMossa(riprova.semimossa)}</h2>
      <p className={clsx('mt-1 text-[15px]', riprova.esito === 'giusto' && 'font-semibold text-best', riprova.esito === 'sbagliato' && 'font-semibold text-blun')}>{testo}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {riprova.esito !== 'giusto' && (
          <Bottone piccolo onClick={onSoluzione}>
            <Lightbulb aria-hidden="true" /> Mostra la soluzione
          </Bottone>
        )}
        <Bottone piccolo variante={riprova.esito === 'giusto' ? 'primario' : 'trasparente'} onClick={onEsci}>
          {riprova.esito === 'giusto' ? 'Continua la revisione' : 'Esci'}
        </Bottone>
      </div>
    </Card>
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
    // Con il colore giusto aggiorno la sintesi e creo i puzzle dai miei errori
    const analisi = await db.analisi.get(partita.id)
    if (analisi) {
      const k = analisi.conteggi[c]
      await db.partite.update(partita.id, {
        sintesi: { precisione: analisi.precisione[c], imprecisioni: k.inac ?? 0, errori: k.mist ?? 0, gravi: k.blun ?? 0, perse: k.miss ?? 0 },
      })
      await creaPuzzlePartita(partita.id)
    }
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
