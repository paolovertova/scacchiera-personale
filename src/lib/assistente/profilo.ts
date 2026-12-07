import type { Cadenza, Partita, Puzzle } from '../../db/db'
import { NOMI_CADENZA } from '../partite/formato'
import { NOMI_TEMI, type Tema } from '../spiegazioni/spiega'
import type { Statistiche } from '../statistiche/calcola'

const GIORNO = 86_400_000
const pc = (x: number) => `${Math.round(x)}%`

/**
 * Chi è il giocatore, in poche righe di testo per Gemini: rating, risultati, aperture,
 * punti deboli e ultime partite. Così Franci risponde sui suoi dati e non in generale.
 */
export function profiloGiocatore(opz: {
  nome?: string
  utente?: string
  stat: Statistiche
  partite: Partita[]
  puzzle: Puzzle[]
  ora?: number
}): string {
  const { stat, ora = Date.now() } = opz
  const righe: string[] = []
  if (opz.nome || opz.utente) righe.push(`Giocatore: ${opz.nome || opz.utente}${opz.utente ? ` (su Chess.com: ${opz.utente})` : ''}.`)
  if (!stat.partite) return [...righe, 'Non ha ancora importato partite.'].join('\n')

  // rating attuale per cadenza, con il massimo e la variazione dell'ultimo mese
  for (const [cadenza, serie] of Object.entries(stat.elo) as [Cadenza, { data: number; elo: number }[]][]) {
    if (!serie?.length) continue
    const ultimo = serie[serie.length - 1]
    const massimo = Math.max(...serie.map((x) => x.elo))
    const meseFa = [...serie].reverse().find((x) => x.data <= ora - 30 * GIORNO)
    const variazione = meseFa ? ultimo.elo - meseFa.elo : null
    righe.push(
      `Rating ${NOMI_CADENZA[cadenza]}: ${ultimo.elo} (massimo ${massimo}${variazione !== null ? `, ${variazione >= 0 ? '+' : ''}${variazione} nell'ultimo mese` : ''}; ${serie.length} partite valutate).`,
    )
  }

  const r = stat.risultati
  righe.push(`Partite importate: ${stat.partite} (vinte ${r.vinte}, patte ${r.patte}, perse ${r.perse}).`)
  righe.push(`Punteggio col Bianco ${pc(stat.perColore.w.punteggio)} su ${stat.perColore.w.partite}, col Nero ${pc(stat.perColore.b.punteggio)} su ${stat.perColore.b.partite}.`)
  if (stat.analizzate) {
    righe.push(`Partite analizzate con Stockfish: ${stat.analizzate}. Precisione media ${stat.precisioneMedia !== null ? pc(stat.precisioneMedia) : 'n.d.'}.`)
    const fasi = (['apertura', 'mediogioco', 'finale'] as const)
      .filter((f) => stat.perFase[f].partite)
      .map((f) => `${f} ${stat.perFase[f].precisione !== null ? pc(stat.perFase[f].precisione!) : 'n.d.'} (${stat.perFase[f].erroriPerPartita.toFixed(1)} errori a partita)`)
    if (fasi.length) righe.push(`Precisione per fase: ${fasi.join(', ')}.`)
  }

  const aperture = (c: 'w' | 'b') =>
    stat.aperture
      .filter((a) => a.colore === c && a.partite >= 3)
      .slice(0, 4)
      .map((a) => `${a.nome} ${a.partite} partite, ${pc(a.punteggio)}`)
  for (const c of ['w', 'b'] as const) {
    const lista = aperture(c)
    if (lista.length) righe.push(`Aperture più giocate col ${c === 'w' ? 'Bianco' : 'Nero'}: ${lista.join('; ')}.`)
  }

  if (stat.ricorrenti.length)
    righe.push(`Errori tattici ricorrenti: ${stat.ricorrenti.slice(0, 5).map((t) => `${NOMI_TEMI[t.tema] ?? t.tema} (${t.volte} volte)`).join(', ')}.`)
  if (stat.motiviSconfitta.length)
    righe.push(`Come perde più spesso: ${stat.motiviSconfitta.slice(0, 3).map((m) => `${m.motivo} (${m.volte})`).join(', ')}.`)

  // puzzle dai suoi errori: quanti risolti e i temi più sbagliati
  const provati = opz.puzzle.filter((p) => p.tentativi)
  if (opz.puzzle.length) {
    const risolti = provati.reduce((s, p) => s + (p.risolti ?? 0), 0)
    const tentativi = provati.reduce((s, p) => s + (p.tentativi ?? 0), 0)
    const sbagliati = new Map<string, number>()
    for (const p of provati) for (const t of p.temi) sbagliati.set(t, (sbagliati.get(t) ?? 0) + (p.tentativi ?? 0) - (p.risolti ?? 0))
    const peggiori = [...sbagliati.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3)
    righe.push(
      `Puzzle dai suoi errori: ${opz.puzzle.length}, provati ${provati.length}${tentativi ? `, risolti al ${pc((risolti / tentativi) * 100)} dei tentativi` : ''}${peggiori.length ? `; sbaglia di più: ${peggiori.map(([t]) => NOMI_TEMI[t as Tema] ?? t).join(', ')}` : ''}.`,
    )
  }

  const ultime = [...opz.partite]
    .filter((p) => p.colore)
    .sort((a, b) => b.data - a.data)
    .slice(0, 5)
  if (ultime.length) {
    righe.push('Ultime partite:')
    for (const p of ultime)
      righe.push(
        `- ${new Date(p.data).toLocaleDateString('it-IT')}, ${NOMI_CADENZA[p.cadenza]}, col ${p.colore === 'w' ? 'Bianco' : 'Nero'} contro ${p.avversario}${p.eloAvversario ? ` (${p.eloAvversario})` : ''}: ${p.risultato}${p.motivo ? ` ${p.motivo}` : ''}${p.apertura ? `, ${p.apertura}` : ''}${p.sintesi ? `, precisione ${pc(p.sintesi.precisione)}` : ''}.`,
      )
  }
  return righe.join('\n')
}
