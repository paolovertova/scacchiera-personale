import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'

type Variante = 'primario' | 'normale' | 'trasparente'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  piccolo?: boolean
}

/** Classi del bottone, riusabili anche sui link (<Link className={classiBottone()} />). */
export function classiBottone(variante: Variante = 'normale', piccolo = false) {
  return clsx(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap select-none',
    'transition-[transform,background-color,filter] duration-150 active:scale-[.97] disabled:opacity-45 disabled:pointer-events-none',
    '[&_svg]:size-[18px] [&_svg]:shrink-0',
    piccolo ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-[18px] text-[15px]',
    variante === 'primario' && 'bg-acc text-acc-ink hover:brightness-105',
    variante === 'normale' && 'border border-line bg-s2 text-ink hover:bg-s3',
    variante === 'trasparente' && 'text-ink hover:bg-s2',
  )
}

export function Bottone({ variante = 'normale', piccolo = false, className, type = 'button', ...resto }: Props) {
  return <button type={type} className={clsx(classiBottone(variante, piccolo), className)} {...resto} />
}
