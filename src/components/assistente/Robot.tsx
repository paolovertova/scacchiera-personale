import clsx from 'clsx'
import { useId } from 'react'

/**
 * Franci, il gattino allenatore: un gattino nero con gli occhi verdi (disegno originale dell'app).
 * Gli occhi sbattono, la bocca si apre quando parla e le orecchie fremono quando pensa.
 */
export function Robot({ dimensione = 44, parla = false, pensa = false }: { dimensione?: number; parla?: boolean; pensa?: boolean }) {
  const u = useId().replace(/:/g, '')
  return (
    <svg width={dimensione} height={dimensione} viewBox="0 0 200 200" aria-hidden="true" className={clsx('shrink-0', pensa && 'gatto-pensa')}>
      {/* sfondo tondo verde, così il gatto nero si vede anche sul tema scuro */}
      <circle cx="100" cy="100" r="100" fill={`url(#${u}sfondo)`} />
      <g transform="translate(10 6) scale(0.9)">
      <defs>
        <radialGradient id={`${u}sfondo`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#d9f36a" />
          <stop offset="1" stopColor="#9cc22a" />
        </radialGradient>
        <radialGradient id={`${u}pelo`} cx="40%" cy="30%" r="75%">
          <stop offset="0" stopColor="#4a4a57" />
          <stop offset="0.45" stopColor="#23232b" />
          <stop offset="1" stopColor="#0b0b10" />
        </radialGradient>
        <linearGradient id={`${u}orecchio`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2c35" />
          <stop offset="1" stopColor="#121218" />
        </linearGradient>
        <linearGradient id={`${u}dentro`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4650" />
          <stop offset="1" stopColor="#2a1d22" />
        </linearGradient>
        <radialGradient id={`${u}iride`} cx="50%" cy="60%" r="60%">
          <stop offset="0" stopColor="#e4ff8a" />
          <stop offset="0.35" stopColor="#9be04a" />
          <stop offset="0.8" stopColor="#3f9a2c" />
          <stop offset="1" stopColor="#1f5a1c" />
        </radialGradient>
        <radialGradient id={`${u}muso`} cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#3c3c47" />
          <stop offset="1" stopColor="#1a1a21" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}naso`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e58c9b" />
          <stop offset="1" stopColor="#a8505f" />
        </linearGradient>
      </defs>

      {/* orecchie */}
      <g className="gatto-orecchie">
        <path d="M34 98 C30 66 36 36 46 20 C52 14 58 16 66 24 C78 38 90 52 96 62 Z" fill={`url(#${u}orecchio)`} />
        <path d="M166 98 C170 66 164 36 154 20 C148 14 142 16 134 24 C122 38 110 52 104 62 Z" fill={`url(#${u}orecchio)`} />
        <path d="M46 84 C46 62 50 42 55 32 C58 29 61 30 65 35 C73 46 80 56 84 64 Z" fill={`url(#${u}dentro)`} />
        <path d="M154 84 C154 62 150 42 145 32 C142 29 139 30 135 35 C127 46 120 56 116 64 Z" fill={`url(#${u}dentro)`} />
        {/* ciuffi dentro le orecchie */}
        <path d="M52 78 l6 -14 M58 76 l5 -16 M64 74 l3 -12" stroke="#8a8a96" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
        <path d="M148 78 l-6 -14 M142 76 l-5 -16 M136 74 l-3 -12" stroke="#8a8a96" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
      </g>

      {/* testa con ciuffi sulle guance */}
      <path d="M100 52 C140 52 170 74 176 110 C178 122 184 128 188 134 C178 134 176 138 180 146 C170 144 166 150 166 156 C152 178 128 188 100 188 C72 188 48 178 34 156 C34 150 30 144 20 146 C24 138 22 134 12 134 C16 128 22 122 24 110 C30 74 60 52 100 52 Z" fill={`url(#${u}pelo)`} />

      {/* ciuffi di pelo */}
      <g stroke="#6d6d7c" strokeWidth="1.1" strokeLinecap="round" opacity="0.45" fill="none">
        <path d="M34 124 l-8 3 M36 132 l-9 6 M166 124 l8 3 M164 132 l9 6" />
        <path d="M60 170 l-3 6 M70 176 l-1 6 M140 170 l3 6 M130 176 l1 6" />
      </g>

      {/* peli sulla fronte */}
      <g stroke="#5b5b69" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.55">
        <path d="M100 62 v14 M92 64 l2 12 M108 64 l-2 12 M84 68 l4 10 M116 68 l-4 10" />
        <path d="M60 92 q6 -4 12 -4 M140 92 q-6 -4 -12 -4" />
      </g>

      {/* muso un po' più chiaro */}
      <ellipse cx="100" cy="148" rx="40" ry="28" fill={`url(#${u}muso)`} />

      {/* occhi */}
      <g className="robot-occhi">
        <g>
          <ellipse cx="70" cy="108" rx="23" ry="21" fill="#0a0a0d" />
          <ellipse cx="70" cy="108" rx="20" ry="18.5" fill={`url(#${u}iride)`} />
          <ellipse cx="70" cy="109" rx="6.5" ry="14.5" fill="#08080a" />
          <ellipse cx="78" cy="99" rx="6" ry="4.6" fill="#fff" />
          <circle cx="61" cy="116" r="2.6" fill="#fff" opacity="0.85" />
          <path d="M50 101 Q70 84 90 101" stroke="#000" strokeOpacity="0.35" strokeWidth="5" fill="none" />
        </g>
        <g>
          <ellipse cx="130" cy="108" rx="23" ry="21" fill="#0a0a0d" />
          <ellipse cx="130" cy="108" rx="20" ry="18.5" fill={`url(#${u}iride)`} />
          <ellipse cx="130" cy="109" rx="6.5" ry="14.5" fill="#08080a" />
          <ellipse cx="138" cy="99" rx="6" ry="4.6" fill="#fff" />
          <circle cx="121" cy="116" r="2.6" fill="#fff" opacity="0.85" />
          <path d="M110 101 Q130 84 150 101" stroke="#000" strokeOpacity="0.35" strokeWidth="5" fill="none" />
        </g>
      </g>

      {/* naso */}
      <path d="M90 134 C90 129 110 129 110 134 C110 138 104 143 100 145 C96 143 90 138 90 134 Z" fill={`url(#${u}naso)`} />
      <ellipse cx="96" cy="133" rx="3" ry="1.5" fill="#fff" opacity="0.5" />

      {/* bocca */}
      <path d="M100 145 v6 M100 151 q-6 7 -14 3 M100 151 q6 7 14 3" stroke="#6c6c78" strokeWidth="2" fill="none" strokeLinecap="round" />
      {parla && <ellipse className="robot-bocca" cx="100" cy="158" rx="7" ry="6" fill="#8a3a48" />}

      {/* baffi */}
      <g stroke="#d9d9e0" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.75">
        <path d="M70 146 Q44 138 14 142 M70 152 Q44 150 16 160 M72 157 Q48 162 26 176" />
        <path d="M130 146 Q156 138 186 142 M130 152 Q156 150 184 160 M128 157 Q152 162 174 176" />
      </g>
      {/* puntini dei baffi */}
      <g fill="#55555f"><circle cx="80" cy="144" r="1.3" /><circle cx="76" cy="149" r="1.3" /><circle cx="82" cy="150" r="1.3" /><circle cx="120" cy="144" r="1.3" /><circle cx="124" cy="149" r="1.3" /><circle cx="118" cy="150" r="1.3" /></g>
      </g>
    </svg>
  )
}
