import { Sparkles } from 'lucide-react'
import { useCodaAnalisi } from '../../store/codaAnalisi'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** Partita non ancora analizzata: pulsante per analizzarla o avanzamento dell'analisi. */
export function StatoAnalisi({ partitaId, semimosse }: { partitaId: string; semimosse: number }) {
  const { coda, corrente, errore, aggiungi } = useCodaAnalisi()
  const profondita = useImpostazioni((s) => s.profondita)
  const posizione = coda.indexOf(partitaId)
  const inCorso = corrente?.id === partitaId
  // Stima grossolana: circa mezzo secondo a posizione a profondità 15
  const secondi = Math.round((semimosse + 1) * 0.5 * Math.pow(1.35, profondita - 15))

  return (
    <Card className="p-4" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-s2 text-acct">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">Revisione con Stockfish</h2>
          {inCorso ? (
            <>
              <p className="text-[13px] text-mut">
                Analizzo la posizione {corrente.fatte} di {corrente.totali}…
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-s3">
                <i className="block h-full rounded-full bg-acc transition-[width] duration-300" style={{ width: `${(corrente.fatte / corrente.totali) * 100}%` }} />
              </div>
            </>
          ) : posizione > 0 ? (
            <p className="text-[13px] text-mut">In coda: prima ci sono {posizione === 1 ? 'un’altra partita' : `altre ${posizione} partite`}.</p>
          ) : (
            <>
              <p className="text-[13px] text-mut">
                Mossa per mossa: errori, mossa migliore, precisione e i momenti decisivi. Circa {secondi < 90 ? `${Math.max(10, Math.round(secondi / 10) * 10)} secondi` : `${Math.round(secondi / 60)} minuti`}; puoi continuare a usare l’app.
              </p>
              <Bottone variante="primario" className="mt-3" onClick={() => aggiungi([partitaId], true)}>
                Analizza la partita
              </Bottone>
            </>
          )}
          {errore && (
            <p role="alert" className="mt-2 text-sm text-blun">
              {errore}
            </p>
          )}
          {posizione > 0 && !inCorso && (
            <Bottone piccolo className="mt-2" onClick={() => aggiungi([partitaId], true)}>
              Analizzala per prima
            </Bottone>
          )}
        </div>
      </div>
    </Card>
  )
}
