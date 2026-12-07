import type { ReactNode } from 'react'
import { Card } from './Card'

/** Messaggio per le sezioni ancora vuote, con disegno, spiegazione e azione. */
export function StatoVuoto({
  titolo,
  testo,
  azione,
  icona,
}: {
  titolo: string
  testo: string
  azione?: ReactNode
  icona?: ReactNode
}) {
  return (
    <Card className="grid justify-items-center gap-3 px-5 py-14 text-center">
      <div aria-hidden="true" className="mb-1">
        {icona ?? <DisegnoScacchiera />}
      </div>
      <h3 className="text-[17px] font-bold">{titolo}</h3>
      <p className="max-w-md text-mut">{testo}</p>
      {azione && <div className="mt-2 flex flex-wrap justify-center gap-2">{azione}</div>}
    </Card>
  )
}

function DisegnoScacchiera() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120">
      <rect x="20" y="20" width="80" height="80" rx="10" fill="var(--s2)" />
      <path d="M20 40h80M20 60h80M20 80h80M40 20v80M60 20v80M80 20v80" stroke="var(--line)" strokeWidth="2" />
      <circle cx="88" cy="32" r="14" fill="var(--acc)" />
      <path d="M82 32h12M88 26v12" stroke="var(--acc-ink)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
