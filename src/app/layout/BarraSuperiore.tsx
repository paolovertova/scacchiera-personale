import { Settings } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '../../components/ui/Logo'
import { IndicatoreCoda } from './IndicatoreCoda'
import { PulsanteAggiorna } from './PulsanteAggiorna'

/** Barra in alto su telefono e iPad verticale. */
export function BarraSuperiore() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/85 px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 backdrop-blur-md lg:hidden">
      <Link to="/" className="flex items-center gap-2.5 font-titolo text-[17px] font-bold">
        <Logo dimensione={28} />
        Scacchiera
      </Link>
      <div className="flex items-center gap-1">
      <IndicatoreCoda compatto />
      <PulsanteAggiorna />
      <Link
        to="/impostazioni"
        aria-label="Impostazioni"
        className="grid size-11 place-items-center rounded-xl text-mut hover:bg-s2 hover:text-ink"
      >
        <Settings className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </Link>
      </div>
    </header>
  )
}
