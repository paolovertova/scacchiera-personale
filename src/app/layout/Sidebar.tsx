import clsx from 'clsx'
import { Settings } from 'lucide-react'
import { NavLink } from 'react-router'
import { Logo } from '../../components/ui/Logo'
import { VOCI_NAV } from '../navigazione'
import { IndicatoreCoda } from './IndicatoreCoda'

const classiVoce = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors [&_svg]:size-[22px] [&_svg]:shrink-0',
    isActive ? 'bg-s2 text-ink [&_svg]:text-acct' : 'text-mut hover:bg-s2 hover:text-ink',
  )

/** Barra laterale per schermi larghi (iPad orizzontale, computer). */
export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line bg-s1 px-3.5 py-5.5 lg:flex">
      <div className="flex items-center gap-2.5 px-2.5 pt-1 pb-5 font-titolo text-[17px] leading-tight font-bold">
        <Logo />
        Scacchiera Personale
      </div>
      <nav aria-label="Sezioni" className="flex flex-col gap-1">
        {VOCI_NAV.map(({ percorso, nome, icona: Icona }) => (
          <NavLink key={percorso} to={percorso} end={percorso === '/'} className={classiVoce}>
            <Icona strokeWidth={1.8} aria-hidden="true" />
            {nome}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-2">
        <IndicatoreCoda />
        <NavLink to="/impostazioni" className={classiVoce}>
          <Settings strokeWidth={1.8} aria-hidden="true" />
          Impostazioni
        </NavLink>
      </div>
    </aside>
  )
}
