import clsx from 'clsx'

/** Franci, il robottino allenatore: una testa con l'antenna a forma di alfiere. */
export function Robot({ dimensione = 44, parla = false, pensa = false }: { dimensione?: number; parla?: boolean; pensa?: boolean }) {
  return (
    <svg width={dimensione} height={dimensione} viewBox="0 0 48 48" aria-hidden="true" className={clsx('shrink-0', pensa && 'robot-pensa')}>
      {/* antenna: la punta dell'alfiere */}
      <line x1="24" y1="5" x2="24" y2="11" stroke="var(--acc-ink)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="5" r="3" fill="var(--c-blun)" className="robot-luce" />
      {/* testa */}
      <rect x="7" y="11" width="34" height="29" rx="10" fill="var(--acc)" stroke="var(--acc-ink)" strokeWidth="2.5" />
      {/* orecchie */}
      <rect x="3" y="21" width="4" height="9" rx="2" fill="var(--acc-ink)" />
      <rect x="41" y="21" width="4" height="9" rx="2" fill="var(--acc-ink)" />
      {/* visiera */}
      <rect x="12" y="17" width="24" height="13" rx="6" fill="var(--acc-ink)" />
      <g className="robot-occhi">
        <circle cx="19" cy="23.5" r="2.8" fill="var(--acc)" />
        <circle cx="29" cy="23.5" r="2.8" fill="var(--acc)" />
      </g>
      {/* bocca */}
      {parla ? (
        <rect x="20" y="32.5" width="8" height="4" rx="2" fill="var(--acc-ink)" className="robot-bocca" />
      ) : (
        <path d="M19 33.5q5 3.5 10 0" fill="none" stroke="var(--acc-ink)" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {/* corpo a scacchi */}
      <path d="M14 40h20l2 6H12z" fill="var(--acc-ink)" />
      <rect x="18" y="41.5" width="4" height="3" fill="var(--acc)" />
      <rect x="26" y="41.5" width="4" height="3" fill="var(--acc)" />
    </svg>
  )
}
