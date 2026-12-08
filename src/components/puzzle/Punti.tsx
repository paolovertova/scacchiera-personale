import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Star } from 'lucide-react'
import { leggiPunti, livello } from '../../lib/puzzle/punti'

/** I punti dei puzzle: livello (dal pedone al re), barra verso il prossimo, punti di oggi e della settimana. */
export function Punti({ compatto = false }: { compatto?: boolean }) {
  const t = useLiveQuery(leggiPunti, [])
  if (!t) return null
  const l = livello(t.totale)
  if (compatto)
    return (
      <p className="inline-flex items-center gap-1.5 text-sm font-semibold" aria-label={`${t.totale} punti, livello ${l.nome}, oggi ${t.oggi}`}>
        <Star className="size-4 fill-current text-[#e6b800]" aria-hidden="true" />
        <span className="tabular-nums">{t.totale.toLocaleString('it-IT')}</span>
        <span className="font-normal text-mut">· oggi +{t.oggi}</span>
      </p>
    )
  return (
    <div className="grid gap-2 rounded-2xl border border-line bg-s1 p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#e6b800]/15">
            <Star className="size-7 fill-current text-[#e6b800]" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] text-mut">Livello {l.numero} · {l.nome}</p>
            <p className="font-titolo text-[28px] leading-none font-extrabold tabular-nums">{t.totale.toLocaleString('it-IT')} punti</p>
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <p>
            <span className="block text-[13px] text-mut">Oggi</span>
            <b className="tabular-nums">+{t.oggi}</b> <span className="text-mut">({t.puzzleOggi} puzzle)</span>
          </p>
          <p>
            <span className="block text-[13px] text-mut">7 giorni</span>
            <b className="tabular-nums">+{t.settimana}</b>
          </p>
        </div>
      </div>
      {l.prossimo && (
        <>
          <div className="h-2.5 rounded-full bg-s2" aria-hidden="true">
            <div className={clsx('h-full rounded-full bg-[#e6b800] transition-[width]')} style={{ width: `${Math.max(2, l.quota * 100)}%` }} />
          </div>
          <p className="text-[13px] text-mut">
            Mancano <b className="text-ink">{l.mancano}</b> punti per diventare <b className="text-ink">{l.prossimo}</b>. Al primo colpo, e di fila, si guadagna di più.
          </p>
        </>
      )}
    </div>
  )
}
