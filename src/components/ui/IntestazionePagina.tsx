import type { ReactNode } from 'react'

export function IntestazionePagina({ titolo, sottotitolo, azioni }: { titolo: string; sottotitolo?: string; azioni?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3.5">
      <div>
        <h1 className="text-[clamp(28px,4vw,40px)] leading-[1.1] font-extrabold">{titolo}</h1>
        {sottotitolo && <p className="mt-1.5 text-mut nascondi-concentrazione">{sottotitolo}</p>}
      </div>
      {azioni && <div className="flex flex-wrap gap-2">{azioni}</div>}
    </header>
  )
}
