import type { Classe } from '../../db/db'
import { INFO_CLASSI } from '../../lib/analisi/riepilogo'

/**
 * Grafico dell'andamento: area chiara = probabilità di vittoria del Bianco.
 * I pallini segnano gli errori; toccando il grafico si va a quella posizione.
 */
export function GraficoValutazione({
  prob,
  classi,
  indice,
  onVai,
  coloriMosse,
  mioColore,
}: {
  prob: number[] // una per posizione
  classi: Classe[] // una per mossa
  indice: number
  onVai: (i: number) => void
  coloriMosse: ('w' | 'b')[]
  mioColore?: 'w' | 'b' | null
}) {
  const L = 600
  const H = 120
  const n = Math.max(1, prob.length - 1)
  const x = (i: number) => (i / n) * L
  const y = (p: number) => H - (p / 100) * H
  const area = `M0 ${H} ` + prob.map((p, i) => `L${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join(' ') + ` L${L} ${H} Z`
  const segnati = classi
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => ['mist', 'miss', 'blun'].includes(c) && (!mioColore || coloriMosse[i] === mioColore))

  function tocca(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    onVai(Math.round(((e.clientX - r.left) / r.width) * n))
  }

  // I pallini sono in HTML: dentro l'SVG deformato diventerebbero ellissi
  return (
    <div
      className="relative h-[92px] w-full cursor-pointer touch-none overflow-hidden rounded-xl"
      onPointerDown={tocca}
      onPointerMove={(e) => e.buttons === 1 && tocca(e)}
      role="img"
      aria-label="Grafico della valutazione: tocca per andare a quella mossa"
    >
      <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" className="block size-full">
        <rect width={L} height={H} fill="#2b2f34" />
        <path d={area} fill="#ecebe6" />
        <line x1="0" x2={L} y1={H / 2} y2={H / 2} stroke="#888" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
        <line x1={x(indice)} x2={x(indice)} y1="0" y2={H} stroke="var(--acc)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {segnati.map(({ c, i }) => (
        <span
          key={i}
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-[#111]"
          style={{ left: `${(x(i + 1) / L) * 100}%`, top: `${(y(prob[i + 1]) / H) * 100}%`, background: INFO_CLASSI[c].colore }}
        />
      ))}
    </div>
  )
}
