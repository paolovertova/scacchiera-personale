import { createElement } from 'react'
import type { SetPezzi } from '../../store/impostazioni'

const NOMI = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' } as const

/** Un singolo pezzo disegnato con il set scelto (per anteprime e pulsanti). */
export function Pezzo({ pezzo, colore = 'white', set, dimensione = 40 }: { pezzo: keyof typeof NOMI; colore?: 'white' | 'black'; set: SetPezzi; dimensione?: number | string }) {
  return (
    <span className={`pezzi-${set} inline-block`} style={{ width: dimensione, height: dimensione }} aria-hidden="true">
      <span className="cg-wrap" style={{ position: 'static', display: 'block', width: '100%', height: '100%' }}>
        {createElement('piece', {
          className: `${NOMI[pezzo]} ${colore}`,
          style: { position: 'static', display: 'block', width: '100%', height: '100%' },
        })}
      </span>
    </span>
  )
}
