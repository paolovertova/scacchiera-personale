import { useId, useRef, useState } from 'react'

export interface Punto {
  x: number // es. timestamp
  y: number
  etichetta: string // testo del tooltip
}

/**
 * Grafico a linea per una sola serie (il titolo la nomina, niente legenda):
 * linea di 2px, griglia leggera, mirino e tooltip al passaggio o al tocco.
 */
export function GraficoLinea({
  punti,
  altezza = 180,
  min,
  max,
  formattaY = (v) => String(Math.round(v)),
  descrizione,
  conPunti = false,
}: {
  punti: Punto[]
  altezza?: number
  min?: number
  max?: number
  formattaY?: (v: number) => string
  descrizione: string
  conPunti?: boolean
}) {
  const id = useId()
  const rif = useRef<HTMLDivElement>(null)
  const [attivo, setAttivo] = useState<number | null>(null)
  if (punti.length < 2) return <p className="py-6 text-center text-sm text-mut">Servono almeno due punti per il grafico.</p>

  const L = 1000 // coordinate interne: la larghezza si adatta col viewBox
  const H = altezza
  const pad = { s: 40, d: 8, a: 10, b: 22 }
  const xs = punti.map((p) => p.x)
  const ys = punti.map((p) => p.y)
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  let y0 = min ?? Math.min(...ys)
  let y1 = max ?? Math.max(...ys)
  if (y0 === y1) {
    y0 -= 10
    y1 += 10
  }
  const margine = (y1 - y0) * 0.08
  if (min === undefined) y0 -= margine
  if (max === undefined) y1 += margine
  const px = (x: number) => pad.s + ((x - x0) / (x1 - x0 || 1)) * (L - pad.s - pad.d)
  const py = (y: number) => pad.a + (1 - (y - y0) / (y1 - y0)) * (H - pad.a - pad.b)
  const tacche = [0, 0.5, 1].map((t) => y0 + t * (y1 - y0))
  const d = punti.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join('')

  function muovi(clientX: number) {
    const r = rif.current?.getBoundingClientRect()
    if (!r) return
    const x = ((clientX - r.left) / r.width) * L
    let migliore = 0
    punti.forEach((p, i) => {
      if (Math.abs(px(p.x) - x) < Math.abs(px(punti[migliore].x) - x)) migliore = i
    })
    setAttivo(migliore)
  }

  const p = attivo !== null ? punti[attivo] : null
  const ultimo = punti[punti.length - 1]
  return (
    <figure className="relative" aria-labelledby={id}>
      <figcaption id={id} className="sr-only">
        {descrizione}
      </figcaption>
      <div
        ref={rif}
        className="relative touch-pan-y"
        onPointerMove={(e) => muovi(e.clientX)}
        onPointerDown={(e) => muovi(e.clientX)}
        onPointerLeave={() => setAttivo(null)}
      >
        <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" className="block w-full" style={{ height: H }} aria-hidden="true">
          {tacche.map((t) => (
            <line key={t} x1={pad.s} x2={L - pad.d} y1={py(t)} y2={py(t)} stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={d} fill="none" stroke="var(--acct)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {p && <line x1={px(p.x)} x2={px(p.x)} y1={pad.a} y2={H - pad.b} stroke="var(--mut)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        </svg>
        {/* etichette e punti in HTML: con preserveAspectRatio="none" il testo SVG si deformerebbe */}
        {tacche.map((t) => (
          <span key={t} className="pointer-events-none absolute left-0 -translate-y-1/2 text-[11px] text-mut tabular-nums" style={{ top: py(t) }}>
            {formattaY(t)}
          </span>
        ))}
        {conPunti &&
          punti.map((q, i) => (
            <span
              key={i}
              className="pointer-events-none absolute size-2 -translate-1/2 rounded-full bg-[var(--acct)] ring-2 ring-[var(--s1)]"
              style={{ left: `${(px(q.x) / L) * 100}%`, top: py(q.y) }}
            />
          ))}
        {!p && (
          <span
            className="pointer-events-none absolute right-0 rounded bg-s1/90 px-1 text-[12px] font-semibold tabular-nums"
            style={{ top: py(ultimo.y) > H / 2 ? py(ultimo.y) - 26 : py(ultimo.y) + 8 }}
          >
            {formattaY(ultimo.y)}
          </span>
        )}
        {p && (
          <>
            <span
              className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-[var(--acct)] ring-2 ring-[var(--s1)]"
              style={{ left: `${(px(p.x) / L) * 100}%`, top: py(p.y) }}
            />
            <div
              role="status"
              className="pointer-events-none absolute z-10 rounded-lg border border-line bg-s1 px-2.5 py-1.5 text-[12px] whitespace-nowrap shadow-card"
              style={{
                left: `${(px(p.x) / L) * 100}%`,
                top: 0,
                transform: `translateX(${px(p.x) > L * 0.7 ? '-105%' : '5%'})`,
              }}
            >
              <b className="tabular-nums">{formattaY(p.y)}</b> <span className="text-mut">{p.etichetta}</span>
            </div>
          </>
        )}
      </div>
    </figure>
  )
}
