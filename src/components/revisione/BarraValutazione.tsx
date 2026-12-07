import clsx from 'clsx'

/**
 * Barra verticale della valutazione: la parte chiara è la probabilità di vittoria del Bianco.
 * Se la scacchiera è girata, il Bianco sta in alto.
 */
export function BarraValutazione({ probBianco, testo, girata, className }: { probBianco: number | null; testo: string; girata: boolean; className?: string }) {
  const p = probBianco ?? 50
  const biancoAvanti = p >= 50
  return (
    <div className={clsx('relative w-[22px] overflow-hidden rounded-md bg-[#3a3d41]', className)} role="meter" aria-label="Valutazione" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={testo}>
      <i
        className={clsx('absolute inset-x-0 bg-[#f1f0ec] transition-[height] duration-300 ease-out', girata ? 'top-0' : 'bottom-0')}
        style={{ height: `${p}%` }}
      />
      <span
        className={clsx(
          'absolute inset-x-0 z-[1] text-center font-titolo text-[9.5px] leading-none font-bold',
          // Il numero sta dalla parte di chi è in vantaggio
          biancoAvanti !== girata ? 'bottom-1 text-[#222]' : 'top-1 text-[#eee]',
        )}
      >
        {testo.replace('+', '').replace('−', '')}
      </span>
    </div>
  )
}
