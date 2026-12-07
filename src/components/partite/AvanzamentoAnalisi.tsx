import { Pause, Sparkles } from 'lucide-react'
import { useCodaAnalisi } from '../../store/codaAnalisi'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** Durata leggibile: "circa 40 minuti", "circa 3 ore e mezza". */
export function durata(ms: number): string {
  const min = Math.round(ms / 60_000)
  if (min < 2) return 'un paio di minuti'
  if (min < 60) return `circa ${min} minuti`
  const ore = ms / 3_600_000
  if (ore < 24) {
    const intere = Math.floor(ore)
    const mezza = ore - intere >= 0.25 && ore - intere < 0.75
    const arrot = ore - intere >= 0.75 ? intere + 1 : intere
    return `circa ${mezza ? intere : arrot} ${(mezza ? intere : arrot) === 1 ? 'ora' : 'ore'}${mezza ? ' e mezza' : ''}`
  }
  const giorni = Math.round(ore / 24)
  return `circa ${giorni} ${giorni === 1 ? 'giorno' : 'giorni'}`
}

/** Avanzamento dell'analisi di tante partite: "partita 12 di 1200", tempo stimato e pausa. */
export function AvanzamentoAnalisi() {
  const { coda, corrente, completate, mediaMs, svuota } = useCodaAnalisi()
  if (coda.length < 2 && completate === 0) return null
  if (!coda.length) return null
  const totale = completate + coda.length
  const numero = completate + 1
  const perc = corrente ? Math.round((corrente.fatte / Math.max(1, corrente.totali)) * 100) : 0
  const resta = mediaMs ? mediaMs * (coda.length - perc / 100) : null
  return (
    <Card className="mb-4 grid gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 animate-pulse text-acct" aria-hidden="true" />
          Analisi: partita {numero} di {totale}
          <span className="font-normal text-mut">({perc}% di questa)</span>
        </p>
        <Bottone piccolo onClick={svuota}>
          <Pause aria-hidden="true" /> Ferma
        </Bottone>
      </div>
      <span className="block h-2 overflow-hidden rounded-full bg-s3" role="progressbar" aria-valuemin={0} aria-valuemax={totale} aria-valuenow={completate}>
        <i className="block h-full rounded-full bg-acc transition-[width] duration-300" style={{ width: `${((completate + perc / 100) / totale) * 100}%` }} />
      </span>
      <p className="text-[13px] text-mut">
        {resta ? `Mancano ${durata(resta)}. ` : ''}Comincio dalle partite più recenti. Tieni l’app aperta: lo schermo resta acceso da solo. Se la chiudi, quando la riapri
        riprende da dove era.
      </p>
    </Card>
  )
}
