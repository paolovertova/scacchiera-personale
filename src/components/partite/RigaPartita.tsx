import { traduciApertura } from '../../lib/aperture/nomi'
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
      className="grid grid-cols-[44px_minmax(0,1fr)_auto_20px] items-center gap-3.5 rounded-2xl border border-line bg-s1 px-4 py-3.5 transition-colors hover:border-mut sm:grid-cols-[44px_minmax(0,1.5fr)_minmax(0,1fr)_auto_20px]"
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
          {traduciApertura(p.apertura) ?? (p.eco ? `ECO ${p.eco}` : `${p.semimosse} semimosse`)}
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
      <Sintesi p={p} />
      <ChevronRight className="size-5 text-mut" aria-hidden="true" />
    </Link>
  )
}

/** Precisione ed errori della partita analizzata (o un'etichetta "da analizzare"). */
function Sintesi({ p }: { p: Partita }) {
  const s = p.sintesi
  if (!s) return <span className="w-[72px] text-right text-[12px] text-mut">da analizzare</span>
  return (
    <span className="grid w-[72px] justify-items-end gap-1">
      <span className="font-titolo text-[19px] leading-none font-bold tabular-nums" aria-label={`Precisione ${Math.round(s.precisione)}%`}>
        {Math.round(s.precisione)}
        <span className="text-[11px] font-semibold text-mut">%</span>
      </span>
      <span className="flex gap-1" aria-label={`${s.gravi} errori gravi, ${s.errori + s.perse} errori, ${s.imprecisioni} imprecisioni`}>
        {s.gravi > 0 && <Conta n={s.gravi} classe="blun" />}
        {s.errori + s.perse > 0 && <Conta n={s.errori + s.perse} classe="mist" />}
        {s.imprecisioni > 0 && <Conta n={s.imprecisioni} classe="inac" />}
      </span>
    </span>
  )
}

function Conta({ n, classe }: { n: number; classe: 'blun' | 'mist' | 'inac' }) {
  return (
    <span className="grid h-[18px] min-w-[22px] place-items-center rounded-[5px] px-1 font-titolo text-[11px] font-bold text-white" style={{ background: `var(--c-${classe})`, color: classe === 'inac' ? '#2a2000' : undefined }}>
      {n}
      {classe === 'blun' ? '??' : classe === 'mist' ? '?' : '?!'}
    </span>
  )
}
