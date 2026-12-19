import { Robot } from '../assistente/Robot'

/** Il logo: il gattino Franci su un quadrato verde lime, come l'icona dell'app. */
export function Logo({ dimensione = 30 }: { dimensione?: number }) {
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-[27%] bg-[#c8ea48]" style={{ width: dimensione, height: dimensione }} aria-hidden="true">
      <Robot dimensione={dimensione * 0.86} />
    </span>
  )
}
