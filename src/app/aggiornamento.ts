/**
 * Aggiorna l'app senza chiuderla: chiede al service worker se c'è una versione nuova,
 * aspetta che sia installata e ricarica la pagina.
 */
export async function aggiornaApp() {
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined)
  if (reg) {
    await reg.update().catch(() => undefined)
    const nuovo = reg.installing ?? reg.waiting
    if (nuovo && nuovo.state !== 'activated') {
      await new Promise<void>((ok) => {
        const fine = setTimeout(ok, 15_000)
        nuovo.addEventListener('statechange', () => {
          if (nuovo.state === 'activated' || nuovo.state === 'redundant') {
            clearTimeout(fine)
            ok()
          }
        })
      })
    }
  }
  location.reload()
}
