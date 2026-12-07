import clsx from 'clsx'
import { Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { percorsoPartita } from '../../components/partite/RigaPartita'
import { useCodaAnalisi } from '../../store/codaAnalisi'

/** Avanzamento dell'analisi in background, visibile da tutte le pagine. */
export function IndicatoreCoda({ compatto = false }: { compatto?: boolean }) {
  const { coda, corrente, completate } = useCodaAnalisi()
  if (!corrente) return null
  const perc = Math.round((corrente.fatte / Math.max(1, corrente.totali)) * 100)
  const altre = coda.length - 1
  if (compatto) {
    return (
      <Link to={percorsoPartita(corrente.id)} className="flex items-center gap-1.5 rounded-full bg-s2 px-2.5 py-1 text-[12px] font-semibold text-mut" aria-label={`Analisi in corso: ${perc}%`}>
        <Sparkles className="size-3.5 animate-pulse text-acct" aria-hidden="true" />
        {altre > 0 ? `${completate + 1}/${completate + coda.length}` : `${perc}%`}
      </Link>
    )
  }
  return (
    <Link to={percorsoPartita(corrente.id)} className={clsx('block rounded-2xl bg-s2 p-3.5 text-[13px] hover:bg-s3')} aria-live="polite">
      <span className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 animate-pulse text-acct" aria-hidden="true" /> Analisi in corso
      </span>
      <span className="mt-0.5 block text-mut">
        {altre > 0 ? `Partita ${completate + 1} di ${completate + coda.length} · ${perc}%` : `${perc}%`}
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-s3">
        <i className="block h-full rounded-full bg-acc transition-[width] duration-300" style={{ width: `${perc}%` }} />
      </span>
    </Link>
  )
}
