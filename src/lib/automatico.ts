import { accodaPartiteNuove } from './analisi/automatica'
import { leggiStatoSync } from './import/chesscom'
import { useImpostazioni } from '../store/impostazioni'
import { useSincronizzazione } from '../store/sincronizzazione'

// Poco: dopo una partita su Chess.com, tornando nell'app deve già comparire
const INTERVALLO = 2 * 60_000
let ultimoControllo = 0

/**
 * All'apertura dell'app (e quando ci torni): scarica in silenzio le partite nuove da Chess.com
 * e mette in coda l'analisi di quelle nuove. Al massimo ogni 2 minuti.
 */
export async function controlloAutomatico(forza = false) {
  if (!forza && Date.now() - ultimoControllo < INTERVALLO) return
  ultimoControllo = Date.now()
  const { usernameChessCom, analisiAutomatica } = useImpostazioni.getState()
  if (usernameChessCom) {
    const stato = await leggiStatoSync(usernameChessCom).catch(() => undefined)
    // anche se su questo dispositivo non hai mai sincronizzato: le partite già presenti non si duplicano
    if (!stato?.ultimaSync || Date.now() - stato.ultimaSync > INTERVALLO) await useSincronizzazione.getState().avvia(usernameChessCom, 1, true)
  }
  if (analisiAutomatica) await accodaPartiteNuove().catch(() => 0)
}
