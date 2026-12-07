import clsx from 'clsx'
import { Eraser, PenLine } from 'lucide-react'
import type { Pennello } from '../../lib/chess/disegno'

const COLORI: { valore: Pennello; nome: string; hex: string }[] = [
  { valore: 'green', nome: 'Verde', hex: '#15781b' },
  { valore: 'red', nome: 'Rosso', hex: '#882020' },
  { valore: 'blue', nome: 'Blu', hex: '#003088' },
  { valore: 'yellow', nome: 'Giallo', hex: '#e68f00' },
]

/**
 * Barra per disegnare frecce: attiva la modalità disegno (il dito disegna invece di muovere),
 * sceglie il colore e cancella tutto. Su computer funziona anche il tasto destro del mouse.
 */
export function StrumentiDisegno({
  attivo,
  onAttiva,
  pennello,
  onPennello,
  onCancella,
  numeroForme,
}: {
  attivo: boolean
  onAttiva: (v: boolean) => void
  pennello: Pennello
  onPennello: (p: Pennello) => void
  onCancella: () => void
  numeroForme: number
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Strumenti di disegno">
      <button
        type="button"
        aria-pressed={attivo}
        onClick={() => onAttiva(!attivo)}
        className={clsx(
          'inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors',
          attivo ? 'border-transparent bg-acc text-acc-ink' : 'border-line bg-s2 hover:bg-s3',
        )}
      >
        <PenLine className="size-[18px]" aria-hidden="true" />
        {attivo ? 'Disegno attivo' : 'Disegna frecce'}
      </button>
      {attivo && (
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Colore della freccia">
          {COLORI.map((c) => (
            <button
              key={c.valore}
              type="button"
              role="radio"
              aria-checked={pennello === c.valore}
              aria-label={c.nome}
              onClick={() => onPennello(c.valore)}
              className={clsx(
                'grid size-11 place-items-center rounded-xl transition-colors',
                pennello === c.valore ? 'bg-s3' : 'hover:bg-s2',
              )}
            >
              <span
                className={clsx('block size-6 rounded-full', pennello === c.valore && 'ring-2 ring-ink ring-offset-2 ring-offset-s3')}
                style={{ background: c.hex }}
              />
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onCancella}
        disabled={numeroForme === 0}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-mut hover:bg-s2 hover:text-ink disabled:opacity-40"
      >
        <Eraser className="size-[18px]" aria-hidden="true" />
        Cancella
      </button>
    </div>
  )
}
