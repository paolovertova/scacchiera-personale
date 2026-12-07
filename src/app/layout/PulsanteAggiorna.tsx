import clsx from 'clsx'
import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { aggiornaApp } from '../aggiornamento'

/** La rotellina: scarica l'ultima versione dell'app e la riapre, senza uscire. */
export function PulsanteAggiorna({ conTesto = false }: { conTesto?: boolean }) {
  const [gira, setGira] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        setGira(true)
        void aggiornaApp()
      }}
      disabled={gira}
      title="Aggiorna l’app"
      aria-label="Aggiorna l’app all’ultima versione"
      className={clsx(
        'flex min-h-11 items-center justify-center gap-3 rounded-xl text-mut hover:bg-s2 hover:text-ink disabled:opacity-70',
        conTesto ? 'px-3 py-2.5 font-medium xl:justify-start' : 'size-11',
      )}
    >
      <RefreshCw className={clsx('size-[22px] shrink-0', gira && 'animate-spin')} strokeWidth={1.8} aria-hidden="true" />
      {conTesto && <span className="sr-only xl:not-sr-only">{gira ? 'Aggiorno…' : 'Aggiorna l’app'}</span>}
    </button>
  )
}
