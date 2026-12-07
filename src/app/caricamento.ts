import { lazy, type ComponentType } from 'react'

const CHIAVE = 'scacchiera-ricaricata'

/**
 * Dopo un aggiornamento dell'app, una pagina aperta con la versione vecchia può cercare
 * file che non esistono più ("Importing a module script failed" su Safari).
 * In quel caso ricarico l'app una volta, così prende la versione nuova.
 * Restituisce false se ho già ricaricato da poco (per non andare in loop).
 */
export function ricaricaPerAggiornamento(): boolean {
  const ultima = Number(sessionStorage.getItem(CHIAVE) ?? 0)
  if (Date.now() - ultima < 15_000) return false
  sessionStorage.setItem(CHIAVE, String(Date.now()))
  location.reload()
  return true
}

/** È l'errore di un file dell'app che non si trova più (versione vecchia in memoria)? */
export const erroreDiAggiornamento = (e: unknown) =>
  /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS/i.test(
    e instanceof Error ? e.message : String(e),
  )

/** Come React.lazy, ma se il file della pagina manca ricarica l'app invece di mostrare un errore. */
export function caricaPagina<T extends ComponentType>(importa: () => Promise<{ default: T }>) {
  return lazy(() =>
    importa().catch((e) => {
      if (erroreDiAggiornamento(e) && ricaricaPerAggiornamento()) return new Promise<{ default: T }>(() => {})
      throw e
    }),
  )
}
