import clsx from 'clsx'
import { ChevronRight, Lightbulb, RotateCcw, Play, MessageCircleQuestion, GraduationCap } from 'lucide-react'
import type { ValutazionePosizione } from '../../db/db'
import { sanItaliano, numeroMossa } from '../../lib/chess/notazione'
import type { MossaClassificata, MossaGiocata } from '../../lib/analisi/classifica'
import { applicaLinea, sanDaUci } from '../../lib/analisi/partita'
import { INFO_CLASSI, CLASSI_ERRORE } from '../../lib/analisi/riepilogo'
import { formattaValutazione } from '../../lib/analisi/valutazione'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { SimboloClasse } from './SimboloClasse'
import { NOMI_TEMI, type Spiegazione } from '../../lib/spiegazioni/spiega'

const FRASE: Record<string, string> = {
  bril: 'è brillante',
  great: 'è una grande mossa',
  best: 'è la mossa migliore',
  exc: 'è eccellente',
  good: 'è una buona mossa',
  inac: "è un'imprecisione",
  mist: 'è un errore',
  miss: "è un'occasione persa",
  blun: 'è un errore grave',
}

const NOTA: Record<string, string> = {
  bril: 'Un sacrificio corretto: il pezzo si può prendere, ma conviene lo stesso.',
  great: "Era l'unica mossa che teneva la posizione: la seconda scelta era molto peggio.",
  miss: "L'avversario aveva appena sbagliato: c'era un modo per approfittarne.",
}

/** Formatta una linea UCI in SAN italiano numerato: "8. dxc6 Cxc6 9. Ad2". */
export function lineaLeggibile(fen: string, linea: string[], massimo = 6): string {
  const passi = applicaLinea(fen, linea, massimo)
  const nero = fen.split(' ')[1] === 'b'
  const numero = Number(fen.split(' ')[5]) || 1
  return passi
    .map((p, i) => {
      const semi = (numero - 1) * 2 + (nero ? 1 : 0) + i
      const prefisso = semi % 2 === 0 ? `${numeroMossa(semi)} ` : i === 0 ? `${numeroMossa(semi)} ` : ''
      return prefisso + sanItaliano(p.san)
    })
    .join(' ')
}

/** Spiegazione della mossa mostrata: classe, valutazione, mossa migliore e azioni. */
export function PannelloMossa({
  indice,
  mossa,
  classificata,
  prima,
  dopo,
  spiegazione,
  mia,
  onGiocaMigliore,
  onRiprova,
  onErroreSuccessivo,
}: {
  indice: number
  mossa?: MossaGiocata
  classificata?: MossaClassificata
  prima?: ValutazionePosizione
  dopo: ValutazionePosizione
  spiegazione?: Spiegazione | null
  mia: boolean
  onGiocaMigliore: () => void
  onRiprova: () => void
  onErroreSuccessivo?: () => void
}) {
  if (!mossa || !classificata || !prima) {
    return (
      <Card className="p-4">
        <p className="font-semibold">Posizione iniziale</p>
        <p className="mt-1 text-sm text-mut">Scorri le mosse con le frecce, tocca il grafico o una mossa della lista. Puoi anche muovere i pezzi per provare varianti.</p>
        {onErroreSuccessivo && (
          <Bottone piccolo className="mt-3" onClick={onErroreSuccessivo}>
            Vai al primo errore <ChevronRight aria-hidden="true" />
          </Bottone>
        )}
      </Card>
    )
  }
  const c = classificata.classe
  const info = INFO_CLASSI[c]
  const eErrore = CLASSI_ERRORE.includes(c)
  const migliorSan = classificata.migliore && classificata.migliore !== mossa.uci ? sanDaUci(mossa.prima, classificata.migliore) : null
  const pct = (p: number) => `${Math.round(p)}%`

  return (
    <Card className="p-4" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SimboloClasse classe={c} grande />
          <p className="text-[17px] leading-snug font-bold">
            <span style={{ color: eErrore || c === 'bril' || c === 'great' ? info.colore : undefined }}>
              {numeroMossa(indice - 1)} {sanItaliano(mossa.san)}
            </span>{' '}
            {FRASE[c]}
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-s2 px-2 py-1 font-titolo text-sm font-bold tabular-nums">{formattaValutazione(dopo)}</span>
      </div>

      {NOTA[c] && <p className="mt-2 text-sm text-mut">{NOTA[c]}</p>}

      <p className="mt-2 text-sm text-mut">
        Probabilità di vittoria {mia ? 'tua' : mossa.colore === 'w' ? 'del Bianco' : 'del Nero'}:{' '}
        <b className={clsx('text-ink', eErrore && 'text-blun')}>
          {pct(classificata.probPrima)} → {pct(classificata.probDopo)}
        </b>
      </p>

      {spiegazione && spiegazione.frasi.length > 0 && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <MessageCircleQuestion className="size-4 text-mut" aria-hidden="true" /> Perché
            {spiegazione.temi.map((t) => (
              <span key={t} className="rounded-full bg-s2 px-2 py-0.5 text-[11.5px] font-medium text-mut">
                {NOMI_TEMI[t]}
              </span>
            ))}
          </p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {spiegazione.frasi.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {mia && spiegazione.consiglio && (
            <p className="mt-2 flex gap-2 text-[13px] text-mut">
              <GraduationCap className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {spiegazione.consiglio}
            </p>
          )}
        </div>
      )}

      {migliorSan && (
        <div className="mt-3 rounded-xl bg-s2 p-3">
          <p className="flex items-center gap-2 text-sm">
            <Lightbulb className="size-4 text-best" aria-hidden="true" />
            <span>
              Migliore: <b className="text-best">{sanItaliano(migliorSan)}</b> <span className="text-mut">({formattaValutazione(prima)})</span>
            </span>
          </p>
          {prima.linea.length > 1 && <p className="mt-1 font-mono text-[12.5px] text-mut">{lineaLeggibile(mossa.prima, prima.linea, 7)}</p>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {migliorSan && (
          <Bottone piccolo onClick={onGiocaMigliore}>
            <Play aria-hidden="true" /> Gioca la migliore
          </Bottone>
        )}
        {mia && eErrore && (
          <Bottone piccolo variante="primario" onClick={onRiprova}>
            <RotateCcw aria-hidden="true" /> Riprova
          </Bottone>
        )}
        {onErroreSuccessivo && (
          <Bottone piccolo variante="trasparente" onClick={onErroreSuccessivo}>
            Errore successivo <ChevronRight aria-hidden="true" />
          </Bottone>
        )}
      </div>
    </Card>
  )
}
