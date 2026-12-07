import clsx from 'clsx'

export function Interruttore({
  attivo,
  onCambia,
  etichetta,
  descrizione,
}: {
  attivo: boolean
  onCambia: (v: boolean) => void
  etichetta: string
  descrizione?: string
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-medium">{etichetta}</span>
        {descrizione && <span className="block text-[13px] text-mut">{descrizione}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={attivo}
        aria-label={etichetta}
        onClick={() => onCambia(!attivo)}
        className={clsx(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          attivo ? 'bg-acc' : 'bg-s3',
        )}
      >
        <span
          className={clsx(
            'absolute top-1 left-1 size-5 rounded-full shadow transition-transform',
            attivo ? 'translate-x-5 bg-acc-ink' : 'bg-white',
          )}
        />
      </button>
    </label>
  )
}
