import clsx from 'clsx'

/**
 * Franci, il gattino allenatore: una foto vera di un gattino rosso
 * («Closeup of Orange Kitten», Wikimedia Commons, CC0 pubblico dominio).
 * Quando parla gli pulsa intorno un anello, quando pensa dondola un po' la testa.
 */
export function Robot({ dimensione = 44, parla = false, pensa = false }: { dimensione?: number; parla?: boolean; pensa?: boolean }) {
  return (
    <span className={clsx('relative inline-block shrink-0 rounded-full', parla && 'gatto-parla', pensa && 'gatto-pensa')} style={{ width: dimensione, height: dimensione }} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}franci.webp`} alt="" width={dimensione} height={dimensione} draggable={false} className="block h-full w-full rounded-full object-cover ring-2 ring-[#f4a259]" />
    </span>
  )
}
