import clsx from 'clsx'
import type { HTMLAttributes } from 'react'

export function Card({ className, ...resto }: HTMLAttributes<HTMLElement>) {
  return <section className={clsx('rounded-2xl border border-line bg-s1 p-5 shadow-card', className)} {...resto} />
}
