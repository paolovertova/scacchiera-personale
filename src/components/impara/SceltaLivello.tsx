import { Gauge } from 'lucide-react'
import { impostaLivello, LIVELLI_FISSI, useLivello } from '../../lib/impara/livello'

/** Livello degli esercizi: automatico (si adatta ai risultati) o fisso. */
export function SceltaLivello({ compatto = false }: { compatto?: boolean }) {
  const l = useLivello()
  if (!l) return null
  const valore = l.auto ? 'auto' : String(l.livello)
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <Gauge className="size-[18px] text-acct" aria-hidden="true" />
      <span className="font-semibold">{compatto ? 'Livello' : 'Livello degli esercizi'}</span>
      <select
        value={valore}
        onChange={(e) =>
          void impostaLivello(e.target.value === 'auto' ? { auto: true, livello: l.livello } : { auto: false, livello: Number(e.target.value) })
        }
        className="min-h-10 rounded-xl border border-line bg-s2 px-2.5 font-semibold"
      >
        <option value="auto">Automatico (ora ≈ {l.livello})</option>
        {LIVELLI_FISSI.map((n) => (
          <option key={n} value={n}>
            Fisso: {n}
          </option>
        ))}
      </select>
      {!compatto && <span className="text-[13px] text-mut">{l.auto ? 'Sale quando risolvi, scende quando sbagli.' : 'Gli esercizi restano intorno a questo rating.'}</span>}
    </label>
  )
}
