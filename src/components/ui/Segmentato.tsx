import clsx from 'clsx'

interface Opzione<T extends string> {
  valore: T
  etichetta: string
}

/** Controllo a segmenti (scelta singola), accessibile come gruppo di radio. */
export function Segmentato<T extends string>({
  opzioni,
  valore,
  onCambia,
  etichetta,
}: {
  opzioni: Opzione<T>[]
  valore: T
  onCambia: (v: T) => void
  etichetta: string
}) {
  return (
    <div role="radiogroup" aria-label={etichetta} className="inline-flex flex-wrap gap-1 rounded-xl bg-s2 p-1">
      {opzioni.map((o) => (
        <button
          key={o.valore}
          type="button"
          role="radio"
          aria-checked={o.valore === valore}
          onClick={() => onCambia(o.valore)}
          className={clsx(
            'min-h-9 rounded-[9px] px-3.5 text-sm font-medium transition-colors',
            o.valore === valore ? 'bg-s1 text-ink shadow-[0_1px_3px_#0003]' : 'text-mut hover:text-ink',
          )}
        >
          {o.etichetta}
        </button>
      ))}
    </div>
  )
}
