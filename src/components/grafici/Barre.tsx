import clsx from 'clsx'

export interface Barra {
  chiave: string
  etichetta: string
  valore: number
  testo: string // valore formattato accanto alla barra
  dettaglio?: string // tooltip
  colore?: string
}

/** Barre orizzontali sottili, una serie: etichetta, barra con estremità arrotondata e valore in testo. */
export function Barre({ barre, massimo, descrizione }: { barre: Barra[]; massimo?: number; descrizione: string }) {
  const top = massimo ?? Math.max(1, ...barre.map((b) => b.valore))
  return (
    <ul className="grid gap-2" aria-label={descrizione}>
      {barre.map((b) => (
        <li key={b.chiave} className="group grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm" title={b.dettaglio}>
          <span className="truncate text-mut group-hover:text-ink">{b.etichetta}</span>
          <span className="h-2.5 rounded-full bg-s2" aria-hidden="true">
            <span
              className={clsx('block h-full rounded-full transition-[filter] group-hover:brightness-110')}
              style={{ width: `${Math.max(b.valore > 0 ? 2 : 0, (b.valore / top) * 100)}%`, background: b.colore ?? 'var(--acct)' }}
            />
          </span>
          <span className="min-w-12 text-right font-semibold tabular-nums">{b.testo}</span>
          {b.dettaglio && <span className="sr-only">{b.dettaglio}</span>}
        </li>
      ))}
    </ul>
  )
}
