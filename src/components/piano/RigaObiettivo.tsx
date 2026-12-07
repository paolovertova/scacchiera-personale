import clsx from 'clsx'
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router'
import type { GiornoPiano } from '../../lib/piano/settimana'

/** Un obiettivo del piano: casella (spuntata da sola), testo, avanzamento e pulsante per farlo. */
export function RigaObiettivo({ o, attivo = true }: { o: GiornoPiano['obiettivi'][number]; attivo?: boolean }) {
  const ok = o.fatti >= o.quanti
  const contenuto = (
    <>
      {ok ? <CheckCircle2 className="size-6 shrink-0 text-acct" aria-hidden="true" /> : <Circle className="size-6 shrink-0 text-mut" aria-hidden="true" />}
      <span className={clsx('min-w-0 flex-1', ok && 'text-mut line-through')}>{o.testo}</span>
      {o.quanti > 1 && (
        <span className="shrink-0 text-[13px] text-mut tabular-nums">
          {o.fatti}/{o.quanti}
        </span>
      )}
      {attivo && !ok && <ArrowRight className="size-4 shrink-0 text-acct" aria-hidden="true" />}
    </>
  )
  return (
    <li>
      {attivo && !ok ? (
        <Link to={o.percorso} className="flex min-h-12 items-center gap-3 rounded-xl bg-s2 px-3 py-2 hover:bg-s3">
          {contenuto}
        </Link>
      ) : (
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-s2 px-3 py-2">{contenuto}</div>
      )}
      <span className="sr-only">{ok ? 'fatto' : `${o.fatti} su ${o.quanti}`}</span>
    </li>
  )
}
