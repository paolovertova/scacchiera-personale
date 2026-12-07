import { useImpostazioni } from '../../store/impostazioni'

/**
 * Suoni sintetizzati con Web Audio: niente file da scaricare.
 * Safari permette l'audio solo dopo un gesto dell'utente, quindi il contesto
 * viene creato al primo tocco.
 */
export type Suono = 'mossa' | 'cattura' | 'scacco' | 'giusto' | 'sbagliato'

type Nota = [frequenza: number, durata: number, forma: OscillatorType, volume: number]
const SEQUENZE: Record<Suono, Nota[]> = {
  mossa: [[300, 0.05, 'triangle', 0.25]],
  cattura: [[200, 0.07, 'triangle', 0.35], [140, 0.06, 'triangle', 0.25]],
  scacco: [[660, 0.07, 'sine', 0.18], [880, 0.09, 'sine', 0.18]],
  giusto: [[523, 0.09, 'sine', 0.2], [659, 0.09, 'sine', 0.2], [784, 0.16, 'sine', 0.2]],
  sbagliato: [[180, 0.18, 'sawtooth', 0.08]],
}

let contesto: AudioContext | null = null

export function preparaAudio() {
  if (contesto) return
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (AC) contesto = new AC()
  } catch {
    contesto = null
  }
}

export function suona(tipo: Suono) {
  if (!useImpostazioni.getState().suoni || !contesto) return
  try {
    let t = contesto.currentTime
    for (const [f, d, forma, v] of SEQUENZE[tipo]) {
      const osc = contesto.createOscillator()
      const gain = contesto.createGain()
      osc.type = forma
      osc.frequency.value = f
      gain.gain.setValueAtTime(v, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + d)
      osc.connect(gain).connect(contesto.destination)
      osc.start(t)
      osc.stop(t + d + 0.02)
      t += d * 0.8
    }
  } catch {
    /* l'audio non è essenziale */
  }
}

/** Sceglie il suono giusto per una mossa appena giocata. */
export function suonoMossa(san: string) {
  suona(san.includes('+') || san.includes('#') ? 'scacco' : san.includes('x') ? 'cattura' : 'mossa')
}
