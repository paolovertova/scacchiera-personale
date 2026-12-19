/** Il logo: la foto del gattino Franci con l'angolo arrotondato, come l'icona dell'app. */
export function Logo({ dimensione = 30 }: { dimensione?: number }) {
  return (
    <img src={`${import.meta.env.BASE_URL}icone/icona-192.png`} alt="" aria-hidden="true" width={dimensione} height={dimensione} draggable={false} className="block shrink-0 rounded-[27%] object-cover" style={{ width: dimensione, height: dimensione }} />
  )
}
