import clsx from 'clsx'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { sanItaliano } from '../../lib/chess/notazione'
import type { Classe } from '../../db/db'
import { SimboloClasse } from '../revisione/SimboloClasse'
import { Bottone } from '../ui/Bottone'

// Nella lista si segnano solo le mosse notevoli, come su Chess.com
const MOSTRA: Classe[] = ['bril', 'great', 'inac', 'mist', 'miss', 'blun']

/**
 * Lista delle mosse a due colonne in notazione italiana.
 * `indice` = semimosse mostrate (0 = posizione iniziale). Se la partita parte col Nero
 * al tratto, `primaNero` sposta la prima mossa nella colonna di destra.
 */
export function ListaMosse({
  mosse,
  indice,
  onVai,
  primaNero = false,
  numeroIniziale = 1,
  vuota = 'Nessuna mossa.',
  className,
  classi,
}: {
  mosse: string[]
  indice: number
  onVai: (i: number) => void
  primaNero?: boolean
  numeroIniziale?: number
  vuota?: string
  className?: string
  /** Classe di ogni mossa dopo l'analisi: mostra il simbolo e colora gli errori. */
  classi?: (Classe | undefined)[]
}) {
  const lista = useRef<HTMLOListElement>(null)
  const sfasamento = primaNero ? 1 : 0

  // Tiene visibile la mossa corrente
  useEffect(() => {
    const el = lista.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const box = lista.current
    if (!el || !box) return
    const sopra = el.offsetTop - box.offsetTop
    if (sopra < box.scrollTop || sopra + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = sopra - box.clientHeight / 2
    }
  }, [indice])

  if (mosse.length === 0) return <p className="py-6 text-center text-sm text-mut">{vuota}</p>

  return (
    <ol ref={lista} className={clsx('grid grid-cols-[2.6em_1fr_1fr] content-start gap-x-1 gap-y-0.5 overflow-y-auto text-[15px]', className)} aria-label="Lista delle mosse">
      {mosse.map((san, i) => {
        const p = i + sfasamento
        return (
          <li key={i} className="contents">
            {(p % 2 === 0 || i === 0) && <span className="py-1 font-titolo text-mut tabular-nums">{Math.floor(p / 2) + numeroIniziale}.</span>}
            {i === 0 && sfasamento === 1 && <span className="py-1 pl-2 text-mut">…</span>}
            <button
              type="button"
              onClick={() => onVai(i + 1)}
              aria-current={indice === i + 1}
              className={clsx('flex items-center gap-1.5 rounded-md px-2 py-1 text-left font-medium', indice === i + 1 ? 'bg-acc text-acc-ink' : 'hover:bg-s2')}
            >
              {sanItaliano(san)}
              {classi?.[i] && MOSTRA.includes(classi[i]!) && <SimboloClasse classe={classi[i]!} />}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Pulsanti inizio / indietro / avanti / fine. */
export function ControlliMosse({ indice, totale, onVai }: { indice: number; totale: number; onVai: (i: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      <Bottone piccolo aria-label="Inizio" onClick={() => onVai(0)} disabled={indice === 0}>
        <ChevronFirst aria-hidden="true" />
      </Bottone>
      <Bottone piccolo aria-label="Mossa precedente" onClick={() => onVai(indice - 1)} disabled={indice === 0}>
        <ChevronLeft aria-hidden="true" />
      </Bottone>
      <Bottone piccolo aria-label="Mossa successiva" onClick={() => onVai(indice + 1)} disabled={indice >= totale}>
        <ChevronRight aria-hidden="true" />
      </Bottone>
      <Bottone piccolo aria-label="Fine" onClick={() => onVai(totale)} disabled={indice >= totale}>
        <ChevronLast aria-hidden="true" />
      </Bottone>
    </div>
  )
}
