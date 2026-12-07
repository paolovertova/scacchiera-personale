import type { Cadenza, Partita } from '../../db/db'

export const NOMI_CADENZA: Record<Cadenza, string> = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Giornaliera' }

const dataBreve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })
const dataLunga = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function formattaData(ms: number, lunga = false): string {
  if (!ms) return 'Data sconosciuta'
  return (lunga ? dataLunga : dataBreve).format(ms)
}

/** "3 min fa", "ieri", "5 giorni fa"… */
export function tempoFa(ms: number, ora = Date.now()): string {
  const s = Math.max(0, Math.round((ora - ms) / 1000))
  if (s < 60) return 'adesso'
  const min = Math.round(s / 60)
  if (min < 60) return `${min} min fa`
  const ore = Math.round(min / 60)
  if (ore < 24) return ore === 1 ? "un'ora fa" : `${ore} ore fa`
  const giorni = Math.round(ore / 24)
  return giorni === 1 ? 'ieri' : `${giorni} giorni fa`
}

/** Tempo dell'orologio: "9:58", "0:07.3" sotto i 10 secondi, "1:02:00" sopra l'ora. */
export function formattaOrologio(secondi: number): string {
  const s = Math.max(0, secondi)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(sec)).padStart(2, '0')}`
  if (s < 10) return `${m}:${sec.toFixed(1).padStart(4, '0')}`
  return `${m}:${String(Math.floor(sec)).padStart(2, '0')}`
}

export function descriviCadenza(p: Pick<Partita, 'cadenza' | 'tempoBase' | 'incremento'>): string {
  if (p.cadenza === 'daily' || p.tempoBase === undefined) return NOMI_CADENZA[p.cadenza]
  const min = p.tempoBase >= 60 ? `${Math.round(p.tempoBase / 60)}` : `${p.tempoBase}s`
  return `${NOMI_CADENZA[p.cadenza]} ${min}+${p.incremento ?? 0}`
}

/**
 * Tempo rimasto a ciascun giocatore dopo `indice` semimosse.
 * Il Bianco muove alle semimosse pari (0, 2, …). Prima della prima mossa: tempo base.
 */
export function orologiAl(orologio: number[] | undefined, indice: number, tempoBase?: number): { w?: number; b?: number } {
  if (!orologio) return {}
  let w = tempoBase
  let b = tempoBase
  for (let i = 0; i < Math.min(indice, orologio.length); i++) {
    if (i % 2 === 0) w = orologio[i]
    else b = orologio[i]
  }
  return { w, b }
}

const MOTIVO_FRASE: Record<string, string> = {
  'scacco matto': 'per scacco matto',
  'per abbandono': 'per abbandono',
  'per tempo': 'per tempo',
  'partita abbandonata': 'per abbandono della partita',
  "patta d'accordo": "d'accordo",
  'per ripetizione': 'per ripetizione',
  'per stallo': 'per stallo',
  'materiale insufficiente': 'per materiale insufficiente',
  'regola delle 50 mosse': 'per la regola delle 50 mosse',
  'tempo con materiale insufficiente': 'per tempo con materiale insufficiente',
}

/** "Hai perso per abbandono", "Patta per ripetizione", "Vince il Bianco per tempo"… */
export function fraseFinale(p: Pick<Partita, 'risultato' | 'esito' | 'motivo'>): string {
  const base =
    p.risultato === 'vinta'
      ? 'Hai vinto'
      : p.risultato === 'persa'
        ? 'Hai perso'
        : p.esito === '1/2-1/2'
          ? 'Patta'
          : p.esito === '1-0'
            ? 'Vince il Bianco'
            : p.esito === '0-1'
              ? 'Vince il Nero'
              : 'Partita non conclusa'
  const motivo = p.motivo ? MOTIVO_FRASE[p.motivo] : undefined
  return motivo && p.esito !== '*' ? `${base} ${motivo}` : base
}
