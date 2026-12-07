import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Partita } from '../../db/db'
import { descriviCadenza, formattaData } from '../../lib/partite/formato'

const BADGE = {
  vinta: { testo: 'V', classe: 'bg-best/20 text-best', nome: 'Vinta' },
  persa: { testo: 'P', classe: 'bg-blun/20 text-blun', nome: 'Persa' },
  patta: { testo: '½', classe: 'bg-s2 text-mut', nome: 'Patta' },
  sconosciuto: { testo: '?', classe: 'bg-s2 text-mut', nome: 'Risultato sconosciuto' },
}

export const percorsoPartita = (id: string) => `/partite/${encodeURIComponent(id)}`

export function PuntoColore({ colore }: { colore: 'w' | 'b' | null }) {
  if (!colore) return null
  return (
    <span
      className={clsx('inline-block size-3 shrink-0 rounded-[3px] border border-mut', colore === 'w' ? 'bg-[#f4f4f0]' : 'bg-[#222]')}
      aria-label={colore === 'w' ? 'col Bianco' : 'col Nero'}
      role="img"
    />
  )
}

/** Una riga della lista partite: risultato, avversario, apertura, data. */
export function RigaPartita({ p }: { p: Partita }) {
  const b = BADGE[p.risultato]
  return (
    <Link
      to={percorsoPartita(p.id)}
      className="grid grid-cols-[44px_minmax(0,1fr)_20px] items-center gap-3.5 rounded-2xl border border-line bg-s1 px-4 py-3.5 transition-colors hover:border-mut sm:grid-cols-[44px_minmax(0,1.5fr)_minmax(0,1fr)_20px]"
    >
      <span className={clsx('grid size-11 place-items-center rounded-xl font-titolo text-[15px] font-extrabold', b.classe)} aria-label={b.nome} role="img">
        {b.testo}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-semibold">
          {p.colore && <PuntoColore colore={p.colore === 'w' ? 'b' : 'w'} />}
          <span className="truncate">{p.avversario}</span>
          {p.eloAvversario && <span className="shrink-0 text-sm font-normal text-mut">({p.eloAvversario})</span>}
        </span>
        <span className="block truncate text-[13px] text-mut">
          {p.apertura ?? (p.eco ? `ECO ${p.eco}` : `${p.semimosse} semimosse`)}
          <span className="sm:hidden"> · {formattaData(p.data)}</span>
        </span>
      </span>
      <span className="hidden min-w-0 text-right text-[13px] text-mut sm:block">
        <span className="block text-ink">{formattaData(p.data)}</span>
        <span className="block truncate">
          {descriviCadenza(p)}
          {p.motivo && ` · ${p.motivo}`}
        </span>
      </span>
      <ChevronRight className="size-5 text-mut" aria-hidden="true" />
    </Link>
  )
}
