import clsx from 'clsx'

/**
 * Franci, il gattino allenatore (disegno originale dell'app): testa di gatto rosso tigrato,
 * occhioni che sbattono, bocca che si muove quando parla e orecchie che fremono quando pensa.
 */
export function Robot({ dimensione = 44, parla = false, pensa = false }: { dimensione?: number; parla?: boolean; pensa?: boolean }) {
  const contorno = '#3b2a20'
  return (
    <svg width={dimensione} height={dimensione} viewBox="0 0 48 48" aria-hidden="true" className={clsx('shrink-0', pensa && 'gatto-pensa')}>
      {/* orecchie */}
      <g className="gatto-orecchie">
        <path d="M7.5 22 9.5 3.5 21.5 13Z" fill="#f4a259" stroke={contorno} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M40.5 22 38.5 3.5 26.5 13Z" fill="#f4a259" stroke={contorno} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M11 16.5 12 8.5 18 13.5Z" fill="#ffb7ab" />
        <path d="M37 16.5 36 8.5 30 13.5Z" fill="#ffb7ab" />
      </g>
      {/* testa */}
      <ellipse cx="24" cy="28" rx="18.5" ry="15.5" fill="#f4a259" stroke={contorno} strokeWidth="1.8" />
      {/* strisce sulla fronte */}
      <path d="M24 13.5v5M19.2 14.5l1.4 4M28.8 14.5l-1.4 4" stroke="#c9692a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6.5 27h3.5M6.8 31h3M41.5 27H38M41.2 31h-3" stroke="#c9692a" strokeWidth="1.6" strokeLinecap="round" />
      {/* muso chiaro e guance */}
      <ellipse cx="24" cy="34.5" rx="9.5" ry="6.8" fill="#fff1e2" />
      <circle cx="12.5" cy="33" r="2.6" fill="#ff9e9e" opacity="0.55" />
      <circle cx="35.5" cy="33" r="2.6" fill="#ff9e9e" opacity="0.55" />
      {/* occhi */}
      <g className="robot-occhi">
        <ellipse cx="17" cy="26.5" rx="3.6" ry="4.3" fill="#2a1d17" />
        <ellipse cx="31" cy="26.5" rx="3.6" ry="4.3" fill="#2a1d17" />
        <circle cx="18.3" cy="25" r="1.4" fill="#fff" />
        <circle cx="32.3" cy="25" r="1.4" fill="#fff" />
        <circle cx="16" cy="28.3" r="0.6" fill="#fff" />
        <circle cx="30" cy="28.3" r="0.6" fill="#fff" />
      </g>
      {/* naso e bocca */}
      <path d="M22.3 31.6h3.4L24 33.5Z" fill="#ff7f86" stroke="#ff7f86" strokeWidth="0.8" strokeLinejoin="round" />
      {parla ? (
        <ellipse cx="24" cy="36.6" rx="2.4" ry="2" fill="#c2414f" className="robot-bocca" />
      ) : (
        <path d="M24 33.5q-1 2.4-3.4 1.3M24 33.5q1 2.4 3.4 1.3" fill="none" stroke={contorno} strokeWidth="1.3" strokeLinecap="round" />
      )}
      {/* baffi */}
      <path d="M14 34.5 4.5 33.5M14 36.5l-9 2M34 34.5l9.5-1M34 36.5l9 2" stroke={contorno} strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
