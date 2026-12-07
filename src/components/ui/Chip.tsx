import clsx from 'clsx'
import type { HTMLAttributes } from 'react'

export function Chip({ className, ...resto }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full bg-s2 px-3 py-1 text-[13px] font-medium whitespace-nowrap text-mut',
        className,
      )}
      {...resto}
    />
  )
}
