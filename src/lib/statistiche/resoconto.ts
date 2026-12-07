import type { Analisi, Partita, Puzzle } from '../../db/db'
import { LEZIONI } from '../impara/lezioni'
import { NOMI_TEMI, type Tema } from '../spiegazioni/spiega'
import { calcolaStatistiche, riepilogoSettimana, type Statistiche } from './calcola'

const GIORNO = 86_400_000
const pc = (x: number) => `${Math.round(x)}%`

export interface Punto {
  testo: string
  /** Lezione di Impara collegata (per il pulsante «Allenati»). */
  lezione?: { percorso: string; titolo: string }
}

export interface Resoconto {
  settimana: ReturnType<typeof riepilogoSettimana>
  /** Errori ricorrenti degli ultimi 30 giorni (o di sempre, se in 30 giorni ci sono poche partite). */
  errori: { tema: Tema; nome: string; volte: number; lezione?: { percorso: string; titolo: string } }[]
  forti: Punto[]
  deboli: Punto[]
  analizzate: number
}

const lezionePer = (t: Tema) => {
  const l = LEZIONI.find((x) => (x.temi as string[]).includes(t))
  return l ? { percorso: `/impara/${l.id}`, titolo: l.titolo } : undefined
}
const NOMI_FASE = { apertura: 'in apertura', mediogioco: 'nel mediogioco', finale: 'nel finale' } as const
const LEZIONE_FASE: Record<'apertura' | 'mediogioco' | 'finale', Punto['lezione']> = { apertura: { percorso: '/aperture', titolo: 'Aperture' }, mediogioco: { percorso: '/impara/presa', titolo: 'Pezzi in presa' }, finale: { percorso: '/impara/teoria/opposizione', titolo: 'Re e pedone contro re' } }

/** Punti forti e punti deboli dalle statistiche delle partite analizzate. */
export function puntiFortiDeboli(stat: Statistiche, puzzle: Puzzle[]): { forti: Punto[]; deboli: Punto[] } {
  const forti: Punto[] = []
  const deboli: Punto[] = []
  if (!stat.partite) return { forti, deboli }

  // colori
  const { w, b } = stat.perColore
  if (w.partite >= 10 && b.partite >= 10 && Math.abs(w.punteggio - b.punteggio) >= 8) {
    const [meglio, peggio] = w.punteggio > b.punteggio ? (['Bianco', 'Nero'] as const) : (['Nero', 'Bianco'] as const)
    forti.push({ testo: `Rendi di più col ${meglio}: ${pc(Math.max(w.punteggio, b.punteggio))} dei punti contro ${pc(Math.min(w.punteggio, b.punteggio))} col ${peggio}.` })
    deboli.push({ testo: `Col ${peggio} fai meno punti: ripassa le aperture che giochi con quel colore.` })
  }

  // aperture con almeno 8 partite
  const aperture = stat.aperture.filter((a) => a.partite >= 8 && a.nome !== 'Sconosciuta')
  const migliore = [...aperture].sort((a, b) => b.punteggio - a.punteggio)[0]
  const peggiore = [...aperture].sort((a, b) => a.punteggio - b.punteggio)[0]
  if (migliore && migliore.punteggio >= 55)
    forti.push({ testo: `${migliore.nome} col ${migliore.colore === 'w' ? 'Bianco' : 'Nero'}: ${pc(migliore.punteggio)} dei punti in ${migliore.partite} partite.` })
  if (peggiore && peggiore !== migliore && peggiore.punteggio <= 45)
    deboli.push({ testo: `${peggiore.nome} col ${peggiore.colore === 'w' ? 'Bianco' : 'Nero'}: solo ${pc(peggiore.punteggio)} dei punti in ${peggiore.partite} partite.` })

  // fasi della partita (servono partite analizzate)
  const fasi = (['apertura', 'mediogioco', 'finale'] as const).filter((f) => stat.perFase[f].partite >= 3)
  if (fasi.length >= 2) {
    const ordinate = [...fasi].sort((a, b) => stat.perFase[a].erroriPerPartita - stat.perFase[b].erroriPerPartita)
    const ok = ordinate[0]
    const ko = ordinate[ordinate.length - 1]
    forti.push({ testo: `Sbagli meno ${NOMI_FASE[ok]} (${stat.perFase[ok].erroriPerPartita.toFixed(1)} errori a partita).` })
    if (stat.perFase[ko].erroriPerPartita > stat.perFase[ok].erroriPerPartita)
      deboli.push({ testo: `Sbagli di più ${NOMI_FASE[ko]}: ${stat.perFase[ko].erroriPerPartita.toFixed(1)} errori a partita.`, lezione: LEZIONE_FASE[ko] })
  }

  // temi tattici ricorrenti
  for (const t of stat.ricorrenti.slice(0, 2))
    deboli.push({ testo: `${NOMI_TEMI[t.tema] ?? t.tema}: ci sei cascato ${t.volte} volte in ${t.partite} partite.`, lezione: lezionePer(t.tema) })

  // come perdi
  const tempo = stat.motiviSconfitta.find((m) => /tempo/i.test(m.motivo))
  if (tempo && stat.risultati.perse && tempo.volte / stat.risultati.perse >= 0.2)
    deboli.push({ testo: `Perdi spesso per tempo (${tempo.volte} partite): gioca più veloce le mosse semplici e tieni il tempo per quelle difficili.` })

  // puzzle
  const provati = puzzle.filter((p) => (p.tentativi ?? 0) > 0)
  if (provati.length >= 15) {
    const tentativi = provati.reduce((s, p) => s + (p.tentativi ?? 0), 0)
    const risolti = provati.reduce((s, p) => s + (p.risolti ?? 0), 0)
    const quota = (risolti / tentativi) * 100
    if (quota >= 60) forti.push({ testo: `Nei puzzle dai tuoi errori sei bravo: risolti al ${pc(quota)} dei tentativi.` })
  }
  if (stat.precisioneMedia !== null && stat.precisioneMedia >= 80) forti.push({ testo: `Precisione media alta: ${pc(stat.precisioneMedia)}.` })
  return { forti, deboli }
}

export function calcolaResoconto(partite: Partita[], analisi: Map<string, Analisi>, puzzle: Puzzle[], ora = Date.now()): Resoconto {
  const settimana = riepilogoSettimana(partite, analisi, puzzle, ora)
  const tutte = calcolaStatistiche(partite, analisi)
  const recenti = calcolaStatistiche(
    partite.filter((p) => p.data >= ora - 30 * GIORNO),
    analisi,
  )
  const fonte = recenti.analizzate >= 5 ? recenti : tutte
  const errori = fonte.ricorrenti.slice(0, 3).map((t) => ({ tema: t.tema, nome: NOMI_TEMI[t.tema] ?? t.tema, volte: t.volte, lezione: lezionePer(t.tema) }))
  return { settimana, errori, ...puntiFortiDeboli(tutte, puzzle), analizzate: tutte.analizzate }
}

/** La risposta di Franci a «Su cosa devo lavorare?» e «Punti forti e deboli». */
export function testoResoconto(r: Resoconto, cosa: 'lavoro' | 'forti'): string {
  if (!r.analizzate && !r.forti.length) return 'Importa e analizza qualche partita: guardando i tuoi errori ti dirò su cosa lavorare.'
  if (cosa === 'forti') {
    const forti = r.forti.length ? `I tuoi punti forti: ${r.forti.map((p) => p.testo).join(' ')}` : 'Per i punti forti mi servono più partite analizzate.'
    const deboli = r.deboli.length ? ` I punti deboli: ${r.deboli.map((p) => p.testo).join(' ')}` : ''
    return forti + deboli
  }
  const priorita = r.deboli.find((p) => p.lezione) ?? r.deboli[0]
  if (!priorita) return 'Non vedo un punto debole netto: continua con i puzzle di ogni giorno e con le lezioni di Impara.'
  const altri = r.deboli.filter((p) => p !== priorita).slice(0, 2)
  return `Lavora prima di tutto su questo: ${priorita.testo}${priorita.lezione ? ` In Impara c’è la lezione «${priorita.lezione.titolo}».` : ''}${altri.length ? ` Poi: ${altri.map((p) => p.testo).join(' ')}` : ''}`
}

/** Le 3 cose da migliorare, in ordine: prima gli errori che ripeti di recente, poi gli altri punti deboli. */
export function priorita(r: Resoconto): Punto[] {
  const righe: Punto[] = r.errori.slice(0, 2).map((e) => ({ testo: `${e.nome}: ci sei cascato ${e.volte} volte di recente.`, lezione: e.lezione }))
  for (const d of r.deboli) {
    if (righe.length >= 3) break
    if (d.lezione && righe.some((x) => x.lezione?.percorso === d.lezione!.percorso)) continue
    righe.push(d)
  }
  return righe
}
