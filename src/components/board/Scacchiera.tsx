import { Chessground } from 'chessground'
import type { Api } from 'chessground/api'
import type { Config } from 'chessground/config'
import type { DrawShape } from 'chessground/draw'
import type { Key } from 'chessground/types'
import { Chess } from 'chess.js'
import clsx from 'clsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { alternaForma, casaDaPunto, type Forma, type Pennello } from '../../lib/chess/disegno'
import { coloreDiTurno, mosseLegali, richiedePromozione, type Colore } from '../../lib/chess/mosse'
import { useImpostazioni } from '../../store/impostazioni'
import { Pezzo } from './Pezzo'

export type PezzoPromozione = 'q' | 'r' | 'b' | 'n'

export interface PropsScacchiera {
  fen: string
  orientamento?: Colore
  /** Chi può muovere: 'turno' = il colore di turno, 'nessuno' = solo visualizzazione. */
  mobile?: Colore | 'turno' | 'nessuno'
  ultimaMossa?: [string, string]
  /** Mossa giocata dall'utente (già legale). La scacchiera aspetta che il genitore aggiorni la FEN. */
  onMossa?: (da: string, a: string, promozione?: PezzoPromozione) => void
  /** Frecce e cerchi automatici (es. mossa migliore del motore): non cancellabili dall'utente. */
  frecceAuto?: Forma[]
  /** Evidenziazioni personalizzate: casa → classe CSS (err, good, hint). */
  evidenzia?: Record<string, string>
  /** Frecce disegnate dall'utente (controllate dal genitore). */
  forme?: Forma[]
  onForme?: (forme: Forma[]) => void
  /** Modalità disegno: il dito disegna frecce invece di muovere i pezzi. */
  disegno?: boolean
  pennello?: Pennello
  etichetta?: string
  className?: string
  /** Bollino sopra una casa (es. la classe dell'ultima mossa nella revisione). */
  simbolo?: { casa: string; contenuto: React.ReactNode }
  /** Forza le coordinate (es. niente coordinate nelle miniature); di base segue le impostazioni. */
  conCoordinate?: boolean
}

const LETTERE = { q: 'Q', r: 'R', b: 'B', n: 'N' } as const
const NOMI_IT: Record<PezzoPromozione, string> = { q: 'Donna', r: 'Torre', b: 'Alfiere', n: 'Cavallo' }

/**
 * Scacchiera basata su chessground. Applica tema, set di pezzi e animazioni dalle impostazioni,
 * gestisce le mosse legali, la scelta della promozione e il disegno di frecce col dito.
 */
export function Scacchiera({
  fen,
  orientamento = 'white',
  mobile = 'nessuno',
  ultimaMossa,
  onMossa,
  frecceAuto,
  evidenzia,
  forme,
  onForme,
  disegno = false,
  pennello = 'green',
  etichetta = 'Scacchiera',
  className,
  simbolo,
  conCoordinate,
}: PropsScacchiera) {
  const holder = useRef<HTMLDivElement>(null)
  const el = useRef<HTMLDivElement>(null)
  const cg = useRef<Api | null>(null)
  const [promozione, setPromozione] = useState<{ da: string; a: string; colore: Colore } | null>(null)
  const [anteprima, setAnteprima] = useState<Forma | null>(null)
  const inizioTocco = useRef<string | null>(null)
  const { scacchiera, pezzi, animazioni, coordinate } = useImpostazioni()

  // Callback sempre aggiornati senza ricreare chessground
  const cbMossa = useRef(onMossa)
  const cbForme = useRef(onForme)
  const fenCorrente = useRef(fen)
  useEffect(() => {
    cbMossa.current = onMossa
    cbForme.current = onForme
    fenCorrente.current = fen
  })

  const chess = useMemo(() => {
    try {
      return new Chess(fen)
    } catch {
      return null
    }
  }, [fen])

  const config = useMemo((): Config => {
    const turno = chess ? coloreDiTurno(chess) : 'white'
    const colMobile = mobile === 'nessuno' ? undefined : mobile === 'turno' ? turno : mobile
    const dests = chess && colMobile === turno ? mosseLegali(chess) : new Map()
    return {
      fen,
      // Senza mosse né frecce la scacchiera è solo da guardare: nessun evento, i tocchi passano oltre
      viewOnly: mobile === 'nessuno' && !onForme,
      orientation: orientamento,
      turnColor: turno,
      check: chess?.inCheck() ? turno : false,
      lastMove: ultimaMossa as Key[] | undefined,
      coordinates: conCoordinate ?? coordinate,
      animation: { enabled: animazioni, duration: 220 },
      highlight: {
        lastMove: true,
        check: true,
        custom: new Map(Object.entries(evidenzia ?? {})) as Map<Key, string>,
      },
      movable: {
        free: false,
        color: colMobile,
        dests: dests as Map<Key, Key[]>,
        showDests: true,
      },
      draggable: { enabled: !!colMobile, showGhost: true },
      selectable: { enabled: !!colMobile },
      premovable: { enabled: false },
    }
  }, [fen, orientamento, mobile, ultimaMossa, evidenzia, chess, animazioni, coordinate, conCoordinate, onForme])

  // Creazione e distruzione di chessground
  useEffect(() => {
    if (!el.current) return
    const api = Chessground(el.current, {
      ...config,
      drawable: {
        enabled: true,
        visible: true,
        eraseOnClick: false,
        onChange: (s) => cbForme.current?.(s.map(daShape)),
      },
      movable: {
        ...config.movable,
        events: {
          after: (da, a) => {
            if (richiedePromozione(fenCorrente.current, da, a)) {
              const p = new Chess(fenCorrente.current).get(da as never)
              setPromozione({ da, a, colore: p?.color === 'w' ? 'white' : 'black' })
            } else cbMossa.current?.(da, a)
          },
        },
      },
    })
    cg.current = api
    return () => {
      api.destroy()
      cg.current = null
    }
    // Creata una sola volta: gli aggiornamenti passano da api.set()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Aggiornamento della posizione e delle opzioni
  const eraSoloVista = useRef(config.viewOnly)
  useEffect(() => {
    const api = cg.current
    if (!api) return
    api.set(config)
    // chessground collega i tocchi solo quando ridisegna tutto: se la scacchiera passa da
    // "solo da guardare" a "mobile" (o viceversa) serve un redrawAll, altrimenti resta bloccata
    if (eraSoloVista.current !== config.viewOnly) {
      eraSoloVista.current = config.viewOnly
      api.redrawAll()
    }
    // set({fen}) cancella le forme disegnate: le rimettiamo
    api.setShapes(([...(forme ?? []), ...(anteprima ? [anteprima] : [])]).map(aShape))
  }, [config, forme, anteprima])

  useEffect(() => {
    cg.current?.setAutoShapes((frecceAuto ?? []).map(aShape))
  }, [frecceAuto, config])

  // Ridisegno quando cambia la dimensione (rotazione iPad, sidebar…)
  useEffect(() => {
    if (!holder.current) return
    const ro = new ResizeObserver(() => cg.current?.redrawAll())
    ro.observe(holder.current)
    return () => ro.disconnect()
  }, [])

  // --- Disegno col dito ---
  function casa(e: React.PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect()
    return casaDaPunto(e.clientX - r.left, e.clientY - r.top, r.width, orientamento)
  }
  function giu(e: React.PointerEvent) {
    const c = casa(e)
    if (!c) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    inizioTocco.current = c
    setAnteprima({ orig: c, brush: pennello })
  }
  function muovi(e: React.PointerEvent) {
    const o = inizioTocco.current
    if (!o) return
    const c = casa(e)
    if (!c) return
    const nuova = c === o ? { orig: o, brush: pennello } : { orig: o, dest: c, brush: pennello }
    if (anteprima?.dest !== nuova.dest) setAnteprima(nuova)
  }
  function su(e: React.PointerEvent) {
    const o = inizioTocco.current
    inizioTocco.current = null
    setAnteprima(null)
    const c = casa(e) ?? anteprima?.dest ?? o
    if (!o || !c) return
    onForme?.(alternaForma(forme ?? [], o, c, pennello))
  }

  function scegli(p: PezzoPromozione | null) {
    const scelta = promozione
    setPromozione(null)
    if (!scelta) return
    if (p) cbMossa.current?.(scelta.da, scelta.a, p)
    else cg.current?.set(config) // annullata: il pedone torna indietro
  }

  return (
    <div
      ref={holder}
      className={clsx('bh', `tema-${scacchiera}`, `pezzi-${pezzi}`, disegno && 'disegno', className)}
      role="img"
      aria-label={etichetta}
    >
      <div ref={el} />
      {simbolo && <Bollino casa={simbolo.casa} orientamento={orientamento}>{simbolo.contenuto}</Bollino>}
      {disegno && (
        <div
          className="strato-disegno"
          onPointerDown={giu}
          onPointerMove={muovi}
          onPointerUp={su}
          onPointerCancel={() => {
            inizioTocco.current = null
            setAnteprima(null)
          }}
          aria-hidden="true"
        />
      )}
      {promozione && (
        <div className="promozione" role="dialog" aria-label="Scegli il pezzo per la promozione">
          <div className="scelte">
            {(['q', 'r', 'b', 'n'] as PezzoPromozione[]).map((p) => (
              <button key={p} type="button" aria-label={NOMI_IT[p]} onClick={() => scegli(p)}>
                <Pezzo pezzo={LETTERE[p]} colore={promozione.colore} set={pezzi} dimensione="80%" />
              </button>
            ))}
            <button type="button" aria-label="Annulla" onClick={() => scegli(null)} className="text-2xl text-mut">
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function aShape(f: Forma): DrawShape {
  return { orig: f.orig as Key, dest: f.dest as Key | undefined, brush: f.brush }
}
function daShape(s: DrawShape): Forma {
  return s.dest ? { orig: s.orig, dest: s.dest, brush: s.brush ?? 'green' } : { orig: s.orig, brush: s.brush ?? 'green' }
}

/** Bollino nell'angolo in alto a destra di una casa. */
function Bollino({ casa, orientamento, children }: { casa: string; orientamento: Colore; children: React.ReactNode }) {
  const col = casa.charCodeAt(0) - 97
  const riga = Number(casa[1]) - 1
  const x = orientamento === 'white' ? col : 7 - col
  const y = orientamento === 'white' ? 7 - riga : riga
  return (
    <div
      className="pointer-events-none absolute z-[4] -translate-x-1/2 -translate-y-1/2 drop-shadow-md"
      style={{ left: `${Math.min(97, ((x + 1) / 8) * 100 - 0.4)}%`, top: `${Math.max(3, (y / 8) * 100 + 0.4)}%` }}
    >
      {children}
    </div>
  )
}
