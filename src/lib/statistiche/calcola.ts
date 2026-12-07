import type { Analisi, Cadenza, Classe, Fase, Partita, Puzzle } from '../../db/db'
import { classificaPartita } from '../analisi/classifica'
import { dividiFasi, faseDi } from '../analisi/fasi'
import { mosseDaPgn } from '../analisi/partita'
import { temiPartita } from '../spiegazioni/partita'
import type { Tema } from '../spiegazioni/spiega'
import { traduciApertura } from '../aperture/nomi'

/** Errori veri e propri (le imprecisioni no): sono quelli che decidono le partite. */
export const CLASSI_ERRORE_STAT: Classe[] = ['mist', 'miss', 'blun']

/** Una mia mossa di una partita analizzata, con quello che serve alle statistiche. */
export interface MiaMossa {
  semimossa: number
  classe: Classe
  precisione: number
  fase: Fase
  rimasto?: number // secondi sul mio orologio dopo la mossa
  frazione?: number // tempo rimasto / tempo base (0-1)
  speso?: number // secondi spesi sulla mossa
  temi: Tema[]
}

const cache = new Map<string, MiaMossa[]>()

/** Le mie mosse classificate di una partita (risultato in cache: il calcolo rilegge il PGN). */
export function mieMosse(p: Partita, a: Analisi): MiaMossa[] {
  const chiave = `${p.id}:${a.creata}:${p.colore}`
  const inCache = cache.get(chiave)
  if (inCache) return inCache
  const io = p.colore
  if (!io) return []
  const { mosse, fens } = mosseDaPgn(p.pgn)
  const classificate = classificaPartita(mosse, a.posizioni)
  const temi = a.temi ?? temiPartita(mosse, a.posizioni, classificate.map((c) => c.classe))
  const fasi = dividiFasi(fens)
  const r: MiaMossa[] = []
  mosse.forEach((m, i) => {
    if (m.colore !== io || !classificate[i]) return
    const clock = p.cadenza !== 'daily' && p.orologio ? p.orologio : undefined
    const rimasto = clock?.[i]
    // tempo prima della mossa: il mio orologio alla mia mossa precedente (o il tempo base)
    const precedente = i >= 2 ? clock?.[i - 2] : p.tempoBase
    const speso = rimasto !== undefined && precedente !== undefined ? Math.max(0, precedente - rimasto + (i >= 2 ? (p.incremento ?? 0) : 0)) : undefined
    r.push({
      semimossa: i,
      classe: classificate[i].classe,
      precisione: classificate[i].precisione,
      fase: faseDi(i, fasi),
      rimasto,
      frazione: rimasto !== undefined && p.tempoBase ? rimasto / p.tempoBase : undefined,
      speso,
      temi: (temi[i] ?? []) as Tema[],
    })
  })
  cache.set(chiave, r)
  return r
}

export interface Fascia {
  etichetta: string
  mosse: number
  errori: number
  tasso: number // errori ogni 100 mosse
}

function fasce(mosse: MiaMossa[], valore: (m: MiaMossa) => number | undefined, limiti: { etichetta: string; da: number; a: number }[]): Fascia[] {
  return limiti.map(({ etichetta, da, a }) => {
    const dentro = mosse.filter((m) => {
      const v = valore(m)
      return v !== undefined && v >= da && v < a
    })
    const errori = dentro.filter((m) => CLASSI_ERRORE_STAT.includes(m.classe)).length
    return { etichetta, mosse: dentro.length, errori, tasso: dentro.length ? (errori / dentro.length) * 100 : 0 }
  })
}

export const FASCE_TEMPO_RIMASTO = [
  { etichetta: 'Più di metà', da: 0.5, a: Infinity },
  { etichetta: 'Tra 20% e 50%', da: 0.2, a: 0.5 },
  { etichetta: 'Tra 10% e 20%', da: 0.1, a: 0.2 },
  { etichetta: 'Meno del 10%', da: 0, a: 0.1 },
]

export const FASCE_VELOCITA = [
  { etichetta: 'Meno di 2 s', da: 0, a: 2 },
  { etichetta: '2–5 s', da: 2, a: 5 },
  { etichetta: '5–15 s', da: 5, a: 15 },
  { etichetta: '15–60 s', da: 15, a: 60 },
  { etichetta: 'Più di 1 min', da: 60, a: Infinity },
]

const punti = (r: Partita['risultato']) => (r === 'vinta' ? 1 : r === 'patta' ? 0.5 : 0)

/** Nome della famiglia d'apertura: "Difesa Siciliana: variante Najdorf" → "Difesa Siciliana". */
export const famigliaApertura = (nome?: string) => (nome ? traduciApertura(nome)!.split(/[:,]/)[0].trim() : 'Sconosciuta')

export interface Statistiche {
  partite: number
  analizzate: number
  risultati: { vinte: number; patte: number; perse: number }
  perColore: Record<'w' | 'b', { partite: number; punteggio: number }>
  precisioneMedia: number | null
  andamentoPrecisione: { data: number; precisione: number; id: string }[]
  elo: Partial<Record<Cadenza, { data: number; elo: number }[]>>
  aperture: { nome: string; colore: 'w' | 'b'; partite: number; punteggio: number }[]
  perFase: Record<Fase, { precisione: number | null; erroriPerPartita: number; partite: number }>
  tempoRimasto: Fascia[]
  velocita: Fascia[]
  conOrologio: number
  ricorrenti: { tema: Tema; volte: number; partite: number }[]
  motiviSconfitta: { motivo: string; volte: number }[]
}

/** Statistiche delle mie partite (solo quelle in cui si sa con che colore giocavo). */
export function calcolaStatistiche(tutte: Partita[], analisi: Map<string, Analisi>): Statistiche {
  const partite = tutte.filter((p) => p.colore).sort((a, b) => a.data - b.data)
  const risultati = { vinte: 0, patte: 0, perse: 0 }
  const perColore = { w: { partite: 0, punti: 0 }, b: { partite: 0, punti: 0 } }
  const elo: Statistiche['elo'] = {}
  const apertureMap = new Map<string, { nome: string; colore: 'w' | 'b'; partite: number; punti: number }>()
  const motivi = new Map<string, number>()
  for (const p of partite) {
    const c = p.colore!
    if (p.risultato === 'vinta') risultati.vinte++
    else if (p.risultato === 'patta') risultati.patte++
    else if (p.risultato === 'persa') {
      risultati.perse++
      if (p.motivo) motivi.set(p.motivo, (motivi.get(p.motivo) ?? 0) + 1)
    }
    perColore[c].partite++
    perColore[c].punti += punti(p.risultato)
    if (p.eloMio && p.data && p.valutata) (elo[p.cadenza] ??= []).push({ data: p.data, elo: p.eloMio })
    const nome = famigliaApertura(p.apertura)
    const k = `${c}:${nome}`
    const a = apertureMap.get(k) ?? { nome, colore: c, partite: 0, punti: 0 }
    a.partite++
    a.punti += punti(p.risultato)
    apertureMap.set(k, a)
  }

  const analizzate = partite.filter((p) => analisi.has(p.id))
  const tutteMosse: MiaMossa[] = []
  const andamentoPrecisione: Statistiche['andamentoPrecisione'] = []
  const fase: Record<Fase, { acc: number[]; errori: number; partite: number }> = {
    apertura: { acc: [], errori: 0, partite: 0 },
    mediogioco: { acc: [], errori: 0, partite: 0 },
    finale: { acc: [], errori: 0, partite: 0 },
  }
  const temi = new Map<Tema, { volte: number; partite: Set<string> }>()
  let conOrologio = 0
  for (const p of analizzate) {
    const a = analisi.get(p.id)!
    const mie = mieMosse(p, a)
    tutteMosse.push(...mie)
    andamentoPrecisione.push({ data: p.data, precisione: a.precisione[p.colore!], id: p.id })
    if (mie.some((m) => m.speso !== undefined)) conOrologio++
    for (const f of ['apertura', 'mediogioco', 'finale'] as Fase[]) {
      const inFase = mie.filter((m) => m.fase === f)
      if (!inFase.length) continue
      fase[f].partite++
      fase[f].acc.push(...inFase.map((m) => m.precisione))
      fase[f].errori += inFase.filter((m) => CLASSI_ERRORE_STAT.includes(m.classe)).length
    }
    for (const m of mie) {
      if (!CLASSI_ERRORE_STAT.includes(m.classe) && m.classe !== 'inac') continue
      for (const t of new Set(m.temi)) {
        if (t === 'perditaMateriale') continue // troppo generico per essere un "tema"
        const x = temi.get(t) ?? { volte: 0, partite: new Set<string>() }
        x.volte++
        x.partite.add(p.id)
        temi.set(t, x)
      }
    }
  }
  const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
  const perFase = Object.fromEntries(
    (Object.keys(fase) as Fase[]).map((f) => [
      f,
      { precisione: media(fase[f].acc), erroriPerPartita: fase[f].partite ? fase[f].errori / fase[f].partite : 0, partite: fase[f].partite },
    ]),
  ) as Statistiche['perFase']

  return {
    partite: partite.length,
    analizzate: analizzate.length,
    risultati,
    perColore: {
      w: { partite: perColore.w.partite, punteggio: perColore.w.partite ? (perColore.w.punti / perColore.w.partite) * 100 : 0 },
      b: { partite: perColore.b.partite, punteggio: perColore.b.partite ? (perColore.b.punti / perColore.b.partite) * 100 : 0 },
    },
    precisioneMedia: media(andamentoPrecisione.map((x) => x.precisione)),
    andamentoPrecisione,
    elo,
    aperture: [...apertureMap.values()]
      .sort((a, b) => b.partite - a.partite)
      .map(({ punti: pt, ...a }) => ({ ...a, punteggio: (pt / a.partite) * 100 })),
    perFase,
    tempoRimasto: fasce(tutteMosse, (m) => m.frazione, FASCE_TEMPO_RIMASTO),
    velocita: fasce(tutteMosse, (m) => m.speso, FASCE_VELOCITA),
    conOrologio,
    ricorrenti: [...temi.entries()].map(([tema, x]) => ({ tema, volte: x.volte, partite: x.partite.size })).sort((a, b) => b.volte - a.volte),
    motiviSconfitta: [...motivi.entries()].map(([motivo, volte]) => ({ motivo, volte })).sort((a, b) => b.volte - a.volte),
  }
}

/** Frasi da allenatore sulla gestione del tempo. */
export function frasiOrologio(s: Pick<Statistiche, 'tempoRimasto' | 'velocita'>): string[] {
  const frasi: string[] = []
  const [comodo, , , zeitnot] = s.tempoRimasto
  if (zeitnot.mosse >= 10 && comodo.mosse >= 10 && zeitnot.tasso > comodo.tasso * 1.5)
    frasi.push(`Con meno del 10% del tempo sbagli ${(zeitnot.tasso / Math.max(comodo.tasso, 0.1)).toFixed(1).replace('.', ',')} volte di più: gestisci meglio l’orologio nella prima parte della partita.`)
  const veloci = s.velocita[0]
  const ragionate = s.velocita.slice(2).reduce((a, f) => ({ mosse: a.mosse + f.mosse, errori: a.errori + f.errori }), { mosse: 0, errori: 0 })
  const tassoRagionate = ragionate.mosse ? (ragionate.errori / ragionate.mosse) * 100 : 0
  if (veloci.mosse >= 10 && ragionate.mosse >= 10 && veloci.tasso > tassoRagionate * 1.5)
    frasi.push('Le mosse giocate in meno di 2 secondi sono quelle in cui sbagli di più: nelle posizioni con catture e scacchi fermati un attimo.')
  if (!frasi.length && zeitnot.mosse + comodo.mosse >= 20) frasi.push('Il tempo non sembra la causa principale dei tuoi errori.')
  return frasi
}

/** Riepilogo della settimana (ultimi 7 giorni) confrontato con i 7 precedenti. */
export function riepilogoSettimana(partite: Partita[], analisi: Map<string, Analisi>, puzzle: Puzzle[], ora = Date.now()) {
  const GIORNO = 86_400_000
  const periodo = (da: number, a: number) => {
    const ps = partite.filter((p) => p.colore && p.data >= da && p.data < a)
    const prec = ps.filter((p) => analisi.has(p.id)).map((p) => analisi.get(p.id)!.precisione[p.colore!])
    return {
      partite: ps.length,
      vinte: ps.filter((p) => p.risultato === 'vinta').length,
      patte: ps.filter((p) => p.risultato === 'patta').length,
      perse: ps.filter((p) => p.risultato === 'persa').length,
      precisione: prec.length ? prec.reduce((s, x) => s + x, 0) / prec.length : null,
      puzzle: puzzle.filter((q) => q.ultimoTentativo && q.ultimoTentativo >= da && q.ultimoTentativo < a).length,
    }
  }
  return { questa: periodo(ora - 7 * GIORNO, ora + 1), precedente: periodo(ora - 14 * GIORNO, ora - 7 * GIORNO) }
}
