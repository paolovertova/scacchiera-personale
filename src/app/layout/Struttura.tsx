import clsx from 'clsx'
import { Minimize2 } from 'lucide-react'
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { preparaAudio } from '../../lib/audio/suoni'
import { sbloccaVoce } from '../../lib/assistente/voce'
import { Assistente } from '../../components/assistente/Assistente'
import { SchermataAccesso } from '../../components/cloud/SchermataAccesso'
import { creaPuzzleMancanti } from '../../lib/puzzle/archivio'
import { controlloAutomatico } from '../../lib/automatico'
import { useCloud } from '../../store/cloud'
import { useImpostazioni } from '../../store/impostazioni'
import { useInterfaccia } from '../../store/interfaccia'
import { BarraSchede } from './BarraSchede'
import { BarraSuperiore } from './BarraSuperiore'
import { Sidebar } from './Sidebar'

/** Struttura dell'app: sidebar su schermi larghi, barra superiore e schede in basso su quelli stretti. */
export function Struttura() {
  const tema = useImpostazioni((s) => s.tema)
  const { concentrazione, setConcentrazione } = useInterfaccia()
  const { pathname } = useLocation()
  const { configurato, pronto, utente } = useCloud()

  // Applica il tema a <html>; "sistema" segue le preferenze del dispositivo
  // All'avvio: puzzle per le partite analizzate che non li hanno ancora (es. prima della Fase 5)
  useEffect(() => {
    creaPuzzleMancanti().catch(() => 0)
    useCloud.getState().avvia() // accesso e sincronizzazione con il cloud, se configurato
    // partite nuove da Chess.com e la loro analisi, in silenzio (dopo un attimo, per dare tempo al cloud)
    const t = setTimeout(() => void controlloAutomatico(true), 4000)
    const visibile = () => document.visibilityState === 'visible' && void controlloAutomatico()
    document.addEventListener('visibilitychange', visibile)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const applica = () => {
      const chiaro = tema === 'chiaro' || (tema === 'sistema' && media.matches)
      document.documentElement.dataset.theme = chiaro ? 'light' : 'dark'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chiaro ? '#f3f2ee' : '#0e1012')
    }
    applica()
    media.addEventListener('change', applica)
    return () => media.removeEventListener('change', applica)
  }, [tema])

  // Torna in cima cambiando pagina ed esce dalla modalità concentrazione
  useEffect(() => {
    window.scrollTo(0, 0)
    setConcentrazione(false)
  }, [pathname, setConcentrazione])

  // L'app è privata: senza accesso si vede solo la pagina con email e password
  if (configurato && !utente) return <SchermataAccesso caricamento={!pronto} />

  return (
    <div
      className={clsx('min-h-dvh lg:grid lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)]', concentrazione && 'concentrazione lg:grid-cols-1 xl:grid-cols-1')}
      onPointerDownCapture={() => {
        preparaAudio()
        sbloccaVoce()
      }}
    >
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-acc focus:px-3 focus:py-2 focus:text-acc-ink">
        Vai al contenuto
      </a>
      {!concentrazione && <Sidebar />}
      <div className="min-w-0">
        {!concentrazione && <BarraSuperiore />}
        <main id="contenuto" className={clsx('mx-auto w-full max-w-[1280px] px-[clamp(16px,3vw,40px)] pt-5 lg:pt-[calc(env(safe-area-inset-top)+28px)]', concentrazione ? 'pb-8' : 'pb-36 lg:pb-24')}>
          <Outlet />
        </main>
      </div>
      {/* Su iPad la barra di stato (ora, batteria) è trasparente: una fascia copre il contenuto che scorre sotto */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-20 hidden h-[env(safe-area-inset-top)] bg-bg lg:block" />
      {!concentrazione && <BarraSchede />}
      {!concentrazione && <Assistente />}
      {concentrazione && (
        <button
          type="button"
          onClick={() => setConcentrazione(false)}
          className="fixed top-[max(12px,env(safe-area-inset-top))] right-3 z-30 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-s1 px-3.5 text-sm font-semibold shadow-card"
        >
          <Minimize2 className="size-[18px]" aria-hidden="true" />
          Esci dalla concentrazione
        </button>
      )}
    </div>
  )
}
