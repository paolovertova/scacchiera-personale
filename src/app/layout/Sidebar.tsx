import clsx from 'clsx'
import { Settings } from 'lucide-react'
import { NavLink } from 'react-router'
import { Logo } from '../../components/ui/Logo'
import { VOCI_NAV } from '../navigazione'
import { IndicatoreCoda } from './IndicatoreCoda'
import { PulsanteAggiorna } from './PulsanteAggiorna'

const classiVoce = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'flex min-h-11 items-center justify-center gap-3 rounded-xl px-3 py-2.5 xl:justify-start font-medium transition-colors [&_svg]:size-[22px] [&_svg]:shrink-0',
    isActive ? 'bg-s2 text-ink [&_svg]:text-acct' : 'text-mut hover:bg-s2 hover:text-ink',
  )

/** Barra laterale: solo icone su iPad in orizzontale (più spazio alla scacchiera), con i nomi sui computer. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line bg-s1 px-2.5 pt-[calc(env(safe-area-inset-top)+22px)] pb-5.5 lg:flex xl:px-3.5">
      <div className="flex items-center justify-center gap-2.5 pt-1 pb-5 font-titolo text-[17px] leading-tight font-bold xl:justify-start xl:px-2.5">
        <Logo />
        <span className="sr-only xl:not-sr-only">Scacchiera Personale</span>
      </div>
      <nav aria-label="Sezioni" className="flex flex-col gap-1">
        {VOCI_NAV.map(({ percorso, nome, icona: Icona }) => (
          <NavLink key={percorso} to={percorso} end={percorso === '/'} className={classiVoce} title={nome}>
            <Icona strokeWidth={1.8} aria-hidden="true" />
            <span className="sr-only xl:not-sr-only">{nome}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-2">
        <div className="hidden xl:block">
          <IndicatoreCoda />
        </div>
        <div className="flex justify-center xl:hidden">
          <IndicatoreCoda compatto />
        </div>
        <PulsanteAggiorna conTesto />
        <NavLink to="/impostazioni" className={classiVoce} title="Impostazioni">
          <Settings strokeWidth={1.8} aria-hidden="true" />
          <span className="sr-only xl:not-sr-only">Impostazioni</span>
        </NavLink>
      </div>
    </aside>
  )
}
