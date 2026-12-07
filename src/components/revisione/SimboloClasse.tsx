import clsx from 'clsx'
import type { Classe } from '../../db/db'
import { INFO_CLASSI } from '../../lib/analisi/riepilogo'

/** Bollino colorato con il simbolo della classe (!!, ?, ★…). */
export function SimboloClasse({ classe, grande = false, className }: { classe: Classe; grande?: boolean; className?: string }) {
  const info = INFO_CLASSI[classe]
  return (
    <span
      role="img"
      aria-label={info.nome}
      title={info.nome}
      className={clsx(
        'inline-grid shrink-0 place-items-center rounded-full font-titolo leading-none font-extrabold text-white',
        grande ? 'size-8 text-[14px]' : 'size-[18px] text-[10px]',
        classe === 'inac' && 'text-[#2a2000]',
        className,
      )}
      style={{ background: info.colore }}
    >
      {info.simbolo}
    </span>
  )
}
