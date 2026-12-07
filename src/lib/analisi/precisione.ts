import type { MossaClassificata } from './classifica'

function deviazioneStandard(xs: number[]): number {
  const media = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((a, x) => a + (x - media) ** 2, 0) / xs.length)
}

/**
 * Precisione della partita per ciascun colore, come su Lichess: media tra una media pesata
 * (le mosse nei momenti "agitati" contano di più) e una media armonica (punisce gli errori gravi).
 * `probBianco` ha una voce per posizione: iniziale + una dopo ogni semimossa.
 */
export function precisionePartita(probBianco: number[], classificate: MossaClassificata[], colori: ('w' | 'b')[]): { w: number; b: number } {
  const n = classificate.length
  if (n === 0) return { w: 0, b: 0 }
  const finestra = Math.max(2, Math.min(8, Math.round(n / 10)))
  const prime = probBianco.slice(0, finestra)
  const finestre: number[][] = []
  for (let i = 0; i < Math.min(finestra, probBianco.length) - 2; i++) finestre.push(prime)
  for (let i = 0; i + finestra <= probBianco.length; i++) finestre.push(probBianco.slice(i, i + finestra))
  const pesi = finestre.map((f) => Math.max(0.5, Math.min(12, deviazioneStandard(f))))

  const calcola = (colore: 'w' | 'b') => {
    let somma = 0
    let sommaPesi = 0
    let inversi = 0
    let conta = 0
    for (let i = 0; i < n; i++) {
      if (colori[i] !== colore) continue
      const acc = classificate[i].precisione
      const peso = pesi[i] ?? 1
      somma += acc * peso
      sommaPesi += peso
      inversi += 1 / Math.max(acc, 1)
      conta++
    }
    if (conta === 0) return 0
    return Math.round(((somma / sommaPesi + conta / inversi) / 2) * 10) / 10
  }
  return { w: calcola('w'), b: calcola('b') }
}
