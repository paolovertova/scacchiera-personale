/** Ripetizione spaziata SM-2 (SuperMemo 2), usata per puzzle e aperture. */
export interface StatoSm2 {
  facilita: number // "easiness factor", minimo 1.3
  intervallo: number // giorni
  ripetizioni: number // risposte giuste di fila
  scadenza: number // timestamp del prossimo ripasso
}

export const GIORNO = 24 * 60 * 60 * 1000

export const nuovoSm2 = (ora = Date.now()): StatoSm2 => ({ facilita: 2.5, intervallo: 0, ripetizioni: 0, scadenza: ora })

/**
 * Aggiorna lo stato dopo un ripasso. `qualita` va da 0 (non risolto) a 5 (risolto subito).
 * Sotto 3 il ripasso ricomincia da capo e il puzzle torna domani.
 */
export function aggiornaSm2(s: StatoSm2, qualita: number, ora = Date.now()): StatoSm2 {
  const q = Math.max(0, Math.min(5, Math.round(qualita)))
  const facilita = Math.max(1.3, s.facilita + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  if (q < 3) return { facilita, intervallo: 1, ripetizioni: 0, scadenza: ora + GIORNO }
  const ripetizioni = s.ripetizioni + 1
  const intervallo = ripetizioni === 1 ? 1 : ripetizioni === 2 ? 6 : Math.round(s.intervallo * s.facilita)
  return { facilita, intervallo, ripetizioni, scadenza: ora + intervallo * GIORNO }
}

/** Qualità del ripasso dal modo in cui è stato risolto il puzzle. */
export function qualitaPuzzle(e: { errori: number; aiuti: number; soluzioneVista: boolean }): number {
  if (e.soluzioneVista) return 1
  if (e.errori === 0 && e.aiuti === 0) return 5
  if (e.errori === 0) return 3 // risolto con un suggerimento
  return 2 // risolto dopo almeno un errore: torna presto
}

/** "domani", "tra 6 giorni", "tra 2 mesi". */
export function descriviIntervallo(giorni: number): string {
  if (giorni <= 1) return 'domani'
  if (giorni < 30) return `tra ${giorni} giorni`
  const mesi = Math.round(giorni / 30)
  return mesi === 1 ? 'tra un mese' : `tra ${mesi} mesi`
}
