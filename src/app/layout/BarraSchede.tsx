import clsx from 'clsx'
import { NavLink } from 'react-router'
import { VOCI_NAV } from '../navigazione'

/** Barra delle schede in basso su telefono e iPad verticale. */
export function BarraSchede() {
  return (
    <nav
      aria-label="Sezioni"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-7 border-t border-line bg-s1/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      {VOCI_NAV.map(({ percorso, nome, icona: Icona }) => (
        <NavLink
          key={percorso}
          to={percorso}
          end={percorso === '/'}
          className={({ isActive }) =>
            clsx(
              'grid min-h-14 min-w-0 justify-items-center gap-0.5 pt-2 pb-1.5 text-[10px] font-medium tracking-tight sm:text-[11px]',
              isActive ? 'text-acct' : 'text-mut',
            )
          }
        >
          <Icona className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
          {nome}
        </NavLink>
      ))}
    </nav>
  )
}
