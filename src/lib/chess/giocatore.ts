/**
 * Riconosce con che colore giocavo confrontando lo username con i tag White/Black del PGN.
 * Il confronto ignora maiuscole e spazi: Chess.com non distingue le maiuscole negli username.
 */
export function coloreGiocatore(
  intestazioni: Record<string, string | undefined>,
  username: string,
): 'w' | 'b' | null {
  const io = username.trim().toLowerCase()
  if (!io) return null
  if ((intestazioni.White ?? '').trim().toLowerCase() === io) return 'w'
  if ((intestazioni.Black ?? '').trim().toLowerCase() === io) return 'b'
  return null
}
