import { Logo } from '../ui/Logo'
import { ModuloAccesso } from './ModuloAccesso'

/** Schermata a tutta pagina quando l'app chiede di accedere prima di mostrare i dati. */
export function SchermataAccesso({ caricamento = false }: { caricamento?: boolean }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-[400px] rounded-2xl border border-line bg-s1 p-6 shadow-card">
        <div className="mb-5 flex items-center gap-3">
          <Logo dimensione={36} />
          <div>
            <h1 className="text-lg font-bold">Scacchiera Personale</h1>
            <p className="text-sm text-mut">Accedi per vedere le tue partite.</p>
          </div>
        </div>
        {caricamento ? <p className="text-mut">Controllo l’accesso…</p> : <ModuloAccesso />}
      </div>
    </main>
  )
}
