import { RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { Bottone } from '../components/ui/Bottone'
import { erroreDiAggiornamento, ricaricaPerAggiornamento } from './caricamento'

/** Al posto della schermata d'errore tecnica: ricarica da sola dopo un aggiornamento, altrimenti un messaggio chiaro. */
export function ErrorePagina() {
  const errore = useRouteError()
  const aggiornamento = erroreDiAggiornamento(errore)
  useEffect(() => {
    if (aggiornamento) ricaricaPerAggiornamento()
  }, [aggiornamento])
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="grid max-w-sm justify-items-center gap-3">
        <h1 className="text-xl font-bold">{aggiornamento ? 'È arrivata una nuova versione' : 'Qualcosa è andato storto'}</h1>
        <p className="text-mut">
          {aggiornamento ? 'Ricarica l’app per usare l’ultima versione. I tuoi dati sono al sicuro.' : 'Ricarica l’app e riprova. I tuoi dati sono al sicuro.'}
        </p>
        <Bottone variante="primario" onClick={() => location.reload()}>
          <RotateCcw aria-hidden="true" /> Ricarica
        </Bottone>
        {!aggiornamento && errore instanceof Error && <p className="text-[12px] text-mut">{errore.message}</p>}
      </div>
    </main>
  )
}
