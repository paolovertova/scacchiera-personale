import { Chess } from 'chess.js'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, ChevronRight, Eye, Lightbulb, Play, RotateCcw, Swords, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db, type Puzzle } from '../../db/db'
import { motoreInterattivo } from '../../hooks/useMotoreLive'
import { daValutazione } from '../../lib/analisi/analizza'
import { sanDaUci } from '../../lib/analisi/partita'
import { suona, suonoMossa } from '../../lib/audio/suoni'
import { numeroMossa, sanItaliano } from '../../lib/chess/notazione'
import { formattaData } from '../../lib/partite/formato'
import { alternativaValida, eMatto } from '../../lib/puzzle/verifica'
import { NOMI_TEMI, type Tema } from '../../lib/spiegazioni/spiega'
import { lineaLeggibile } from '../revisione/PannelloMossa'
import { indizio } from '../../lib/assistente/conoscenza'
import { percheSbagliata } from '../../lib/puzzle/perche'
import { aggiungiPunti, calcolaPunti, spiegaSoluzione, type Punteggio } from '../../lib/puzzle/punti'
import { giocaUci } from '../../lib/spiegazioni/geometria'
import { useAssistente, useContestoAssistente } from '../../store/assistente'
import { Scacchiera, type PezzoPromozione } from '../board/Scacchiera'
import { StrumentiDisegno } from '../board/StrumentiDisegno'
import type { Forma, Pennello } from '../../lib/chess/disegno'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { percorsoPartita } from '../partite/RigaPartita'

export interface EsitoPuzzle {
  errori: number
  aiuti: number
  soluzioneVista: boolean
}

type Stato = 'gioca' | 'risponde' | 'verifico' | 'sbagliata' | 'perche' | 'risolto' | 'alternativa' | 'mostrata'

/**
 * Risoluzione di un puzzle: la mossa giusta fa rispondere l'avversario, quella sbagliata
 * colora la casa di rosso e il pezzo torna indietro. Una mossa diversa dalla soluzione
 * è accettata se Stockfish conferma che vince comunque. La scacchiera non resta mai bloccata.
 */
export function Risolutore({
  puzzle,
  onFinito,
  onProssimo,
  testoProssimo = 'Prossimo',
  ultimaIniziale,
  serie = 0,
  onGioca,
}: {
  /** Prima di andare a giocare contro Stockfish (es. la sessione passa al puzzle successivo). */
  onGioca?: () => void
  /** Puzzle di fila risolti al primo colpo prima di questo (per il bonus dei punti). */
  serie?: number
  puzzle: Puzzle
  onFinito: (e: EsitoPuzzle) => void
  onProssimo: () => void
  testoProssimo?: string
  /** Mossa dell'avversario che ha portato alla posizione (UCI), evidenziata all'inizio. */
  ultimaIniziale?: string
}) {
  const colore = new Chess(puzzle.fen).turn()
  const [fen, setFen] = useState(puzzle.fen)
  const [passo, setPasso] = useState(0)
  const [stato, setStato] = useState<Stato>('gioca')
  const iniziale = (): [string, string] | undefined => (ultimaIniziale ? [ultimaIniziale.slice(0, 2), ultimaIniziale.slice(2, 4)] : undefined)
  const [ultima, setUltima] = useState<[string, string] | undefined>(iniziale)
  const [evidenzia, setEvidenzia] = useState<Record<string, string> | undefined>()
  const [perche, setPerche] = useState<string | null>(null)
  const [punteggio, setPunteggio] = useState<Punteggio | null>(null)
  const [tentata, setTentata] = useState<string | null>(null) // l'ultima mossa sbagliata, per confrontarla con la migliore
  const vai = useNavigate()
  // La confutazione della mossa sbagliata: la mia mossa e le risposte migliori di Stockfish, da far vedere sulla scacchiera
  const [confutazione, setConfutazione] = useState<{ fenPrima: string; mosse: string[]; san: string[] } | null>(null)
  const [mostrata, setMostrata] = useState(-1) // ultima mossa della confutazione già giocata sulla scacchiera
  const [frecciaPerche, setFrecciaPerche] = useState<Forma[] | undefined>()
  // Frecce disegnate per ragionare sulla posizione: si cancellano a ogni mossa, come su Lichess
  const [forme, setForme] = useState<Forma[]>([])
  const [disegno, setDisegno] = useState(false)
  const [pennello, setPennello] = useState<Pennello>('green')
  useEffect(() => setForme([]), [fen])
  // sul telefono porto in vista l'esito (giusto, sbagliato, risolto) se è sotto la barra
  const esitoRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (stato === 'sbagliata' || stato === 'risolto' || stato === 'alternativa' || stato === 'mostrata')
      esitoRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [stato, perche])
  const esito = useRef<EsitoPuzzle>({
    errori: 0,
    aiuti: 0,
    soluzioneVista: false,
  })
  const finito = useRef(false)
  const versione = useRef(0) // annulla le risposte in ritardo se il puzzle cambia
  const fenPasso = useRef(puzzle.fen) // posizione in cui tocca a me, al passo corrente
  const partita = useLiveQuery(() => db.partite.get(puzzle.partitaId), [puzzle.partitaId])
  const temiNomi = puzzle.temi.map((t) => NOMI_TEMI[t as Tema] ?? t)
  useContestoAssistente({
    pagina: puzzle.partitaId ? 'Puzzle tratto da una tua partita' : 'Esercizio di una lezione di tattica',
    fen,
    mioColore: colore,
    segreto: !['risolto', 'alternativa', 'mostrata'].includes(stato),
    fatti: [
      ...(temiNomi.length
        ? [
            {
              domanda: 'Di che tema è?',
              testo: `Il tema di questo puzzle: ${temiNomi.join(', ').toLowerCase()}.`,
            },
          ]
        : []),
      ...(puzzle.mossaGiocata
        ? [
            {
              domanda: 'Cosa avevo giocato?',
              testo: `In partita avevi giocato ${sanItaliano(sanDaUci(puzzle.fen, puzzle.mossaGiocata) ?? puzzle.mossaGiocata)}. Ora cerca la mossa giusta!`,
            },
          ]
        : []),
    ],
  })

  useEffect(() => {
    versione.current++
    fenPasso.current = puzzle.fen
    setFen(puzzle.fen)
    setPasso(0)
    setStato('gioca')
    setUltima(iniziale())
    setEvidenzia(undefined)
    esito.current = { errori: 0, aiuti: 0, soluzioneVista: false }
    finito.current = false
    setPerche(null)
    setConfutazione(null)
    setFrecciaPerche(undefined)
    setPunteggio(null)
    setTentata(null)
  }, [puzzle.id, puzzle.fen])

  function chiudi(s: Stato) {
    setStato(s)
    if (finito.current) return
    finito.current = true
    const e = esito.current
    const p = calcolaPunti({ mieMosse: Math.ceil(puzzle.soluzione.length / 2), errori: e.errori, aiuti: e.aiuti, soluzioneVista: e.soluzioneVista, serie })
    setPunteggio(p)
    void aggiungiPunti(p.punti, !e.errori && !e.aiuti && !e.soluzioneVista)
    onFinito({ ...esito.current })
  }

  /** L'avversario gioca la sua risposta della soluzione. */
  function risposta(fenOra: string, k: number) {
    const v = versione.current
    setStato('risponde')
    setTimeout(() => {
      if (v !== versione.current) return
      const c = new Chess(fenOra)
      const u = puzzle.soluzione[k]
      const m = c.move({
        from: u.slice(0, 2),
        to: u.slice(2, 4),
        promotion: u[4],
      })
      suonoMossa(m.san)
      fenPasso.current = c.fen()
      setFen(c.fen())
      setUltima([m.from, m.to])
      setEvidenzia(undefined)
      setPasso(k + 1)
      setStato('gioca')
    }, 450)
  }

  async function muovi(da: string, a: string, promozione?: PezzoPromozione) {
    if (stato !== 'gioca' && stato !== 'sbagliata') return
    const c = new Chess(fenPasso.current)
    let m
    try {
      m = c.move({ from: da, to: a, promotion: promozione ?? 'q' })
    } catch {
      return setFen(fenPasso.current)
    }
    const uci = m.from + m.to + (m.promotion ?? '')
    const fenPrima = fenPasso.current
    setPerche(null)
    setConfutazione(null)
    setFrecciaPerche(undefined)
    setFen(c.fen())
    setUltima([m.from, m.to])
    const giusta = uci === puzzle.soluzione[passo] || eMatto(c.fen())
    if (giusta) {
      suona('giusto')
      setEvidenzia({ [m.to]: 'good' })
      if (passo + 1 >= puzzle.soluzione.length || eMatto(c.fen())) return chiudi('risolto')
      return risposta(c.fen(), passo + 1)
    }
    suonoMossa(m.san)
    // Mossa diversa: chiedo a Stockfish se vince lo stesso
    const v = versione.current
    setStato('verifico')
    let valida = false
    let dopo = null
    try {
      // anche se Stockfish non risponde, dopo qualche secondo la scacchiera si sblocca
      const r = await Promise.race([
        motoreInterattivo().cerca(c.fen(), { profondita: 14, tempo: 2500 }),
        new Promise<never>((_, no) => setTimeout(() => no(new Error('tempo')), 8000)),
      ])
      dopo = daValutazione(r.valutazione)
      if (puzzle.attesa) valida = alternativaValida(puzzle.attesa, dopo, colore)
    } catch {
      valida = false
    }
    if (v !== versione.current) return
    if (valida) {
      suona('giusto')
      setEvidenzia({ [m.to]: 'good' })
      return chiudi('alternativa')
    }
    suona('sbagliato')
    esito.current.errori++
    // al secondo errore Franci dà un indizio, senza svelare la mossa
    if (esito.current.errori === 2 && puzzle.soluzione[passo]) useAssistente.getState().dici(`Non mollare! ${indizio(fenPrima, puzzle.soluzione[passo])}`)
    setEvidenzia({ [m.to]: 'err' })
    setTentata(sanItaliano(m.san))
    setPerche(percheSbagliata(fenPrima, uci, passo === 0 ? puzzle.attesa : undefined, puzzle.soluzione.slice(passo), dopo))
    // la mia mossa e fino a 4 semimosse della risposta migliore (avversario, io, avversario, io)
    if (dopo?.linea.length) {
      const prova = new Chess(fenPrima)
      const mosse: string[] = []
      const san: string[] = []
      for (const u of [uci, ...dopo.linea.slice(0, 4)]) {
        const x = giocaUci(prova, u)
        if (!x) break
        mosse.push(u)
        san.push(sanItaliano(x.san))
      }
      if (mosse.length > 1) setConfutazione({ fenPrima, mosse, san })
    }
    setStato('sbagliata')
    // il pezzo torna indietro: si può subito riprovare
    setTimeout(() => {
      if (v !== versione.current) return
      setFen(fenPrima)
      setUltima(passo === 0 ? iniziale() : undefined)
    }, 650)
  }

  /** Gioca sulla scacchiera la mossa sbagliata e la risposta dell'avversario, con frecce rosse, poi si ferma. */
  function faiVedere() {
    if (!confutazione) return
    const v = ++versione.current
    const c = new Chess(confutazione.fenPrima)
    setStato('perche')
    setFen(confutazione.fenPrima)
    setUltima(undefined)
    setEvidenzia(undefined)
    setMostrata(-1)
    confutazione.mosse.forEach((u, i) => {
      const quando = 400 + i * 1500
      // prima la freccia (rossa per l'avversario, gialla per me), poi la mossa
      setTimeout(() => {
        if (v !== versione.current) return
        setFrecciaPerche([{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: i % 2 === 0 ? 'yellow' : 'red' }])
      }, quando)
      setTimeout(() => {
        if (v !== versione.current) return
        const m = giocaUci(c, u)
        if (!m) return
        suonoMossa(m.san)
        setFen(c.fen())
        setUltima([m.from, m.to])
        setEvidenzia(i % 2 === 1 ? { [m.to]: 'err' } : undefined)
        setFrecciaPerche(undefined)
        setMostrata(i)
      }, quando + 800)
    })
  }

  /** Torna alla posizione del puzzle dopo la dimostrazione. */
  function riprova() {
    versione.current++
    setFen(fenPasso.current)
    setUltima(passo === 0 ? iniziale() : undefined)
    setEvidenzia(undefined)
    setFrecciaPerche(undefined)
    setMostrata(-1)
    setStato('sbagliata')
  }

  function suggerimento() {
    const u = puzzle.soluzione[passo]
    if (!u) return
    esito.current.aiuti++
    setEvidenzia({ [u.slice(0, 2)]: 'hint' })
  }

  function mostraSoluzione() {
    esito.current.soluzioneVista = true
    const v = ++versione.current
    // riparto dalla posizione corrente e gioco il resto della soluzione, una mossa alla volta
    const c = new Chess(fenPasso.current)
    setFen(fenPasso.current)
    const resto = puzzle.soluzione.slice(passo)
    chiudi('mostrata')
    resto.forEach((u, i) => {
      setTimeout(
        () => {
          if (v !== versione.current) return
          try {
            const m = c.move({
              from: u.slice(0, 2),
              to: u.slice(2, 4),
              promotion: u[4],
            })
            suonoMossa(m.san)
            setFen(c.fen())
            setUltima([m.from, m.to])
            setEvidenzia(undefined)
          } catch {
            /* linea non più valida: mi fermo */
          }
        },
        250 + i * 700,
      )
    })
  }

  const fine = stato === 'risolto' || stato === 'alternativa' || stato === 'mostrata'
  const nomeColore = colore === 'w' ? 'Bianco' : 'Nero'
  const mattoIn = puzzle.attesa?.mate ? Math.abs(puzzle.attesa.mate) : null
  const consegna =
    mattoIn && puzzle.soluzione.length === mattoIn * 2 - 1
      ? `Il ${nomeColore} dà matto in ${mattoIn}`
      : puzzle.classe === 'miss'
        ? `L’avversario ha sbagliato: approfittane col ${nomeColore}`
        : `Tocca al ${nomeColore}: trova la mossa migliore`
  const spiegazione = fine ? spiegaSoluzione(puzzle.fen, puzzle.soluzione) : []
  const giocata = puzzle.mossaGiocata ? sanDaUci(puzzle.fen, puzzle.mossaGiocata) : null
  const mieMosse = Math.ceil(puzzle.soluzione.length / 2)

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto grid w-full max-w-[min(100%,calc(100dvh-370px),720px)] gap-3 lg:max-w-[min(100%,calc(100dvh-230px),720px)]">
        <Scacchiera
          fen={fen}
          orientamento={colore === 'w' ? 'white' : 'black'}
          mobile={fine || stato === 'risponde' || stato === 'verifico' || stato === 'perche' ? 'nessuno' : colore === 'w' ? 'white' : 'black'}
          onMossa={muovi}
          ultimaMossa={ultima}
          evidenzia={evidenzia}
          frecceAuto={frecciaPerche}
          forme={forme}
          onForme={setForme}
          disegno={disegno}
          pennello={pennello}
          etichetta={consegna}
        />
        {/* Esito e pulsanti subito sotto la scacchiera: sul telefono devono vedersi senza scorrere */}
        <div ref={esitoRef} className="grid scroll-mt-4 scroll-mb-32 gap-2.5 rounded-2xl border border-line bg-s1 p-3 lg:scroll-mb-6" aria-live="polite">
          {stato === 'gioca' && passo > 0 && <p className="text-sm font-semibold text-best">Giusto! Continua.</p>}
          {stato === 'gioca' && passo === 0 && <p className="text-sm text-mut">{consegna}</p>}
          {stato === 'risponde' && <p className="text-sm font-semibold text-best">Giusto! Ora risponde l’avversario…</p>}
          {stato === 'verifico' && <p className="text-sm text-mut">Mossa diversa dalla soluzione: chiedo a Stockfish se vince lo stesso…</p>}
          {stato === 'sbagliata' && (
            <p className="flex items-center gap-2 text-sm font-semibold text-blun">
              <XCircle className="size-5" aria-hidden="true" /> Non è la mossa giusta: riprova.
            </p>
          )}
          {(stato === 'sbagliata' || stato === 'perche') && perche && (
            <p className="text-sm">
              <span className="font-semibold">Perché: </span>
              {perche}
            </p>
          )}
          {stato === 'mostrata' && perche && tentata && (
            <p className="text-sm">
              <span className="font-semibold">La tua {tentata} non andava: </span>
              {perche.charAt(0).toLowerCase() + perche.slice(1)}
            </p>
          )}
          {stato === 'perche' && confutazione && (
            <ol className="flex flex-wrap gap-1.5 text-sm" aria-label="La mossa e la risposta dell'avversario">
              {confutazione.san.map((x, i) => (
                <li
                  key={i}
                  className={clsx(
                    'rounded-lg px-2 py-1 font-semibold transition-opacity',
                    i % 2 === 0 ? 'bg-[#e68f00]/20' : 'bg-blun/20 text-blun',
                    i > mostrata && 'opacity-35',
                  )}
                >
                  {i === 0 ? 'Tu: ' : i === 1 ? 'Risposta: ' : ''}
                  {x}
                </li>
              ))}
            </ol>
          )}
          {stato === 'risolto' && (
            <p className="flex items-center gap-2 font-semibold text-best">
              <CheckCircle2 className="size-5" aria-hidden="true" />{' '}
              {esito.current.errori === 0 && esito.current.aiuti === 0 ? 'Perfetto, risolto al primo colpo!' : 'Risolto!'}
            </p>
          )}
          {stato === 'alternativa' && (
            <p className="flex items-center gap-2 font-semibold text-best">
              <CheckCircle2 className="size-5" aria-hidden="true" /> Anche questa mossa vince: Stockfish la approva.
            </p>
          )}
          {stato === 'mostrata' && <p className="font-semibold">{puzzle.partitaId ? 'Ecco la soluzione. Questo puzzle tornerà presto.' : 'Ecco la soluzione.'}</p>}
          {fine && spiegazione.length > 0 && (
            <div className="text-sm">
              <p className="font-semibold">
                {stato === 'alternativa' ? 'La soluzione prevista, e perché funziona:' : stato === 'mostrata' ? 'La mossa migliore, e perché è la migliore:' : 'Perché funziona:'}
              </p>
              <ul className="mt-1 grid gap-0.5">
                {spiegazione.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
          )}
          {punteggio && (
            <div className={clsx('flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2', punteggio.punti ? 'bg-best/15' : 'bg-s2')}>
              <span className={clsx('font-titolo text-2xl font-extrabold tabular-nums', punteggio.punti ? 'text-best' : 'text-mut')}>+{punteggio.punti} punti</span>
              <span className="text-[13px] text-mut">{punteggio.voci.join(' · ')}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {stato === 'perche' ? (
              <>
                <Bottone piccolo variante="primario" onClick={riprova}>
                  <RotateCcw aria-hidden="true" /> Riprova il puzzle
                </Bottone>
                <Bottone piccolo onClick={faiVedere} disabled={!confutazione || mostrata < confutazione.mosse.length - 1}>
                  <Play aria-hidden="true" /> Rivedi
                </Bottone>
              </>
            ) : !fine ? (
              <>
                {stato === 'sbagliata' && confutazione && (
                  <Bottone piccolo variante="primario" onClick={faiVedere}>
                    <Play aria-hidden="true" /> Fammi vedere
                  </Bottone>
                )}
                <Bottone piccolo onClick={suggerimento} disabled={stato !== 'gioca' && stato !== 'sbagliata'}>
                  <Lightbulb aria-hidden="true" /> Suggerimento
                </Bottone>
                <Bottone piccolo variante="trasparente" onClick={mostraSoluzione} disabled={stato === 'verifico' || stato === 'risponde'}>
                  <Eye aria-hidden="true" /> {stato === 'sbagliata' ? 'Qual è la migliore e perché' : 'Mostra soluzione'}
                </Bottone>
              </>
            ) : (
              <>
                <Bottone variante="primario" onClick={onProssimo}>
                  {testoProssimo} <ChevronRight aria-hidden="true" />
                </Bottone>
                <Bottone
                  onClick={() => {
                    const fenFinale = fen
                    onGioca?.()
                    vai(`/gioca?fen=${encodeURIComponent(fenFinale)}&colore=${colore}&da=puzzle`)
                  }}
                >
                  <Swords aria-hidden="true" /> Continua contro Stockfish
                </Bottone>
              </>
            )}
          </div>
        </div>
        <StrumentiDisegno attivo={disegno} onAttiva={setDisegno} pennello={pennello} onPennello={setPennello} onCancella={() => setForme([])} numeroForme={forme.length} />
      </div>
      <Card className="grid gap-4 p-4">
        <div>
          <p className="flex items-center gap-2 text-[17px] font-bold">
            <span className={clsx('size-3.5 rounded-full border border-line', colore === 'w' ? 'bg-white' : 'bg-black')} aria-hidden="true" />
            {consegna}
          </p>
          <p className="mt-1 text-sm text-mut">{mieMosse > 1 ? `${mieMosse} mosse da trovare` : 'Una mossa da trovare'}</p>
        </div>

        {fine && (
          <div className="grid gap-2 rounded-xl bg-s2 p-3 text-sm">
            <p>
              Soluzione: <span className="font-mono text-[13px]">{lineaLeggibile(puzzle.fen, puzzle.soluzione, 9)}</span>
            </p>
            {giocata && (
              <p className="text-mut">
                Nella partita avevi giocato {numeroMossa(puzzle.semimossa)} {sanItaliano(giocata)}.
              </p>
            )}
            {puzzle.temi.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {puzzle.temi.map((t) => (
                  <span key={t} className="rounded-full bg-s3 px-2 py-0.5 text-[12px] text-mut">
                    {NOMI_TEMI[t as Tema] ?? t}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {partita && (
          <p className="border-t border-line pt-3 text-[13px] text-mut">
            Dalla tua partita contro <b className="text-ink">{partita.avversario}</b>
            {partita.data ? ` · ${formattaData(partita.data)}` : ''} ·{' '}
            <Link to={percorsoPartita(partita.id)} className="font-semibold text-acct">
              apri la partita
            </Link>
          </p>
        )}
      </Card>
    </div>
  )
}
