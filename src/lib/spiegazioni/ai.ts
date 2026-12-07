/**
 * Punto di estensione per spiegazioni scritte da un modello di intelligenza artificiale.
 *
 * È DISATTIVATO: l'app resta gratuita e funziona senza internet. Le spiegazioni vengono
 * dalle regole in spiega.ts. Per attivarlo in futuro basterà impostare AI_ATTIVA a true
 * e implementare la chiamata qui sotto (ad esempio verso un servizio con una propria chiave),
 * senza toccare il resto dell'app: il pannello della mossa mostra il testo se arriva.
 */
export const AI_ATTIVA = false

/**
 * @param posizione FEN prima della mossa
 * @param mossa mossa giocata (UCI)
 * @param linea linea migliore di Stockfish (UCI)
 * @returns testo in italiano, oppure null se il servizio non è attivo
 */
export async function spiegaErrore(posizione: string, mossa: string, linea: string[]): Promise<string | null> {
  if (!AI_ATTIVA) return null
  void posizione
  void mossa
  void linea
  throw new Error('Servizio di spiegazione AI non configurato.')
}
