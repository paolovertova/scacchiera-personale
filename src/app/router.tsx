import { Suspense, type ReactNode } from 'react'
import { createHashRouter } from 'react-router'
import { Struttura } from './layout/Struttura'
import Oggi from '../pages/Oggi'
import { caricaPagina as lazy } from './caricamento'
import { ErrorePagina } from './ErrorePagina'

// Le pagine meno usate si caricano solo quando servono
const Partite = lazy(() => import('../pages/Partite'))
const Puzzle = lazy(() => import('../pages/Puzzle'))
const Aperture = lazy(() => import('../pages/Aperture'))
const AperturaLezione = lazy(() => import('../pages/AperturaLezione'))
const LezioneImpara = lazy(() => import('../pages/LezioneImpara'))
const TeoriaImpara = lazy(() => import('../pages/TeoriaImpara'))
const Piano = lazy(() => import('../pages/Piano'))
const Impara = lazy(() => import('../pages/Impara'))
const Statistiche = lazy(() => import('../pages/Statistiche'))
const Impostazioni = lazy(() => import('../pages/Impostazioni'))
const ScacchieraLibera = lazy(() => import('../pages/ScacchieraLibera'))
const Partita = lazy(() => import('../pages/Partita'))
const Gioca = lazy(() => import('../pages/Gioca'))
const NonTrovata = lazy(() => import('../pages/NonTrovata'))

const attesa = (el: ReactNode) => <Suspense fallback={<p className="py-10 text-center text-mut">Caricamento…</p>}>{el}</Suspense>

/**
 * Router con hash (#/partite): funziona su qualsiasi hosting statico (GitHub Pages, Firebase)
 * senza regole di riscrittura degli indirizzi.
 */
export const router = createHashRouter([
  {
    element: <Struttura />,
    errorElement: <ErrorePagina />,
    children: [
      { index: true, element: <Oggi /> },
      { path: 'partite', element: attesa(<Partite />) },
      { path: 'partite/:id', element: attesa(<Partita />) },
      { path: 'puzzle', element: attesa(<Puzzle />) },
      { path: 'aperture', element: attesa(<Aperture />) },
      { path: 'aperture/:id', element: attesa(<AperturaLezione />) },
      { path: 'impara', element: attesa(<Impara />) },
      { path: 'impara/teoria/:id', element: attesa(<TeoriaImpara />) },
      { path: 'impara/:id', element: attesa(<LezioneImpara />) },
      { path: 'piano', element: attesa(<Piano />) },
      { path: 'statistiche', element: attesa(<Statistiche />) },
      { path: 'impostazioni', element: attesa(<Impostazioni />) },
      { path: 'scacchiera', element: attesa(<ScacchieraLibera />) },
      { path: 'gioca', element: attesa(<Gioca />) },
      { path: '*', element: attesa(<NonTrovata />) },
    ],
  },
])
