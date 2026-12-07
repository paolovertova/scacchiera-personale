import { accodaPartiteNuove } from './analisi/automatica'
import { leggiStatoSync } from './import/chesscom'
import { useImpostazioni } from '../store/impostazioni'
import { useSincronizzazione } from '../store/sincronizzazione'

const MEZZ_ORA = 30 * 60_000
let ultimoControllo = 0

/**
 * All'apertura dell'app (e quando ci torni): scarica in silenzio le partite nuove da Chess.com
 * e mette in coda l'analisi di quelle nuove. Al massimo ogni mezz'ora.
 */
export async function controlloAutomatico(forza = false) {
  if (!forza && Date.now() - ultimoControllo < MEZZ_ORA) return
  ultimoControllo = Date.now()
  const { usernameChessCom, analisiAutomatica } = useImpostazioni.getState()
  if (usernameChessCom) {
    const stato = await leggiStatoSync(usernameChessCom).catch(() => undefined)
    // solo dopo la prima sincronizzazione fatta a mano (che sceglie quanti mesi scaricare)
    if (stato?.ultimaSync && Date.now() - stato.ultimaSync > MEZZ_ORA) await useSincronizzazione.getState().avvia(usernameChessCom, 3, true)
  }
  if (analisiAutomatica) await accodaPartiteNuove().catch(() => 0)
}
