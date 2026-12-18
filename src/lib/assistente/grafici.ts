import type { Barra } from '../../components/grafici/Barre'
import type { Punto } from '../../components/grafici/Linea'
import type { Cadenza } from '../../db/db'
import { formattaData, NOMI_CADENZA } from '../partite/formato'
import { NOMI_TEMI } from '../spiegazioni/spiega'
import type { Fascia, Statistiche } from '../statistiche/calcola'

/**
 * I grafici che Franci sa mostrare al posto della pagina Statistiche. Li calcola l'app dalle partite vere:
 * Franci (o le regole) sceglie solo quale. Un id è "elo", "precisione", ... oppure "elo:blitz".
 */
export const GRAFICI = {
  elo: 'Rating nel tempo',
  precisione: 'Precisione delle partite analizzate',
  risultati: 'Vinte, patte e perse',
  colori: 'Punteggio col Bianco e col Nero',
  fasi: 'Precisione per fase della partita',
  errori: 'Errori tattici più frequenti',
  'aperture-bianco': 'Aperture col Bianco',
  'aperture-nero': 'Aperture col Nero',
  tempo: 'Errori ogni 100 mosse per tempo rimasto',
  sconfitte: 'Come perdi più spesso',
} as const

export type Grafico =
  | { titolo: string; tipo: 'linea'; punti: Punto[]; formatta: (v: number) => string; min?: number; max?: number }
  | { titolo: string; tipo: 'barre'; barre: Barra[]; massimo?: number }

const pc = (v: number) => `${Math.round(v)}%`
const virgola = (v: number) => v.toFixed(1).replace('.', ',')

/** Calcola un grafico dalle statistiche. Senza dati abbastanza torna null. */
export function calcolaGrafico(s: Statistiche, id: string): Grafico | null {
  if (id === 'elo' || id.startsWith('elo:')) {
    const cadenze = (Object.keys(s.elo) as Cadenza[]).sort((a, b) => (s.elo[b]?.length ?? 0) - (s.elo[a]?.length ?? 0))
    const c = (id.slice(4) as Cadenza) || cadenze[0]
    const serie = c ? s.elo[c] : undefined
    if (!serie || serie.length < 2) return null
    return { titolo: `Rating ${NOMI_CADENZA[c].toLowerCase()}`, tipo: 'linea', formatta: (v) => String(Math.round(v)), punti: serie.map((x) => ({ x: x.data, y: x.elo, etichetta: formattaData(x.data) })) }
  }
  switch (id) {
    case 'precisione':
      return s.andamentoPrecisione.length < 2
        ? null
        : { titolo: GRAFICI.precisione, tipo: 'linea', min: 0, max: 100, formatta: pc, punti: s.andamentoPrecisione.map((x) => ({ x: x.data, y: x.precisione, etichetta: formattaData(x.data) })) }
    case 'risultati': {
      const { vinte, patte, perse } = s.risultati
      if (!s.partite) return null
      return {
        titolo: GRAFICI.risultati,
        tipo: 'barre',
        barre: [
          { chiave: 'v', etichetta: 'Vinte', valore: vinte, testo: String(vinte), colore: 'var(--c-best)' },
          { chiave: 'p', etichetta: 'Patte', valore: patte, testo: String(patte), colore: 'var(--mut)' },
          { chiave: 'x', etichetta: 'Perse', valore: perse, testo: String(perse), colore: 'var(--c-blun)' },
        ],
      }
    }
    case 'colori':
      return !s.partite
        ? null
        : {
            titolo: GRAFICI.colori,
            tipo: 'barre',
            massimo: 100,
            barre: (['w', 'b'] as const).map((c) => ({ chiave: c, etichetta: c === 'w' ? 'Bianco' : 'Nero', valore: s.perColore[c].punteggio, testo: pc(s.perColore[c].punteggio), dettaglio: `${s.perColore[c].partite} partite` })),
          }
    case 'fasi': {
      const fasi = (['apertura', 'mediogioco', 'finale'] as const).filter((f) => s.perFase[f].precisione !== null)
      return !fasi.length
        ? null
        : {
            titolo: GRAFICI.fasi,
            tipo: 'barre',
            massimo: 100,
            barre: fasi.map((f) => ({ chiave: f, etichetta: f[0].toUpperCase() + f.slice(1), valore: s.perFase[f].precisione!, testo: pc(s.perFase[f].precisione!), dettaglio: `${virgola(s.perFase[f].erroriPerPartita)} errori a partita` })),
          }
    }
    case 'errori':
      return !s.ricorrenti.length
        ? null
        : { titolo: GRAFICI.errori, tipo: 'barre', barre: s.ricorrenti.slice(0, 6).map((t) => ({ chiave: t.tema, etichetta: NOMI_TEMI[t.tema] ?? t.tema, valore: t.volte, testo: `${t.volte} volte`, colore: 'var(--c-mist)' })) }
    case 'aperture-bianco':
    case 'aperture-nero': {
      const c = id === 'aperture-bianco' ? 'w' : 'b'
      const a = s.aperture.filter((x) => x.colore === c).slice(0, 6)
      return !a.length ? null : { titolo: GRAFICI[id], tipo: 'barre', massimo: 100, barre: a.map((x) => ({ chiave: x.nome, etichetta: x.nome, valore: x.punteggio, testo: pc(x.punteggio), dettaglio: `${x.partite} partite` })) }
    }
    case 'tempo':
      return !s.conOrologio ? null : { titolo: GRAFICI.tempo, tipo: 'barre', barre: fasce(s.tempoRimasto) }
    case 'sconfitte':
      return !s.motiviSconfitta.length ? null : { titolo: GRAFICI.sconfitte, tipo: 'barre', barre: s.motiviSconfitta.slice(0, 5).map((m) => ({ chiave: m.motivo, etichetta: m.motivo, valore: m.volte, testo: String(m.volte) })) }
  }
  return null
}

const fasce = (f: Fascia[]): Barra[] =>
  f.map((x) => ({ chiave: x.etichetta, etichetta: x.etichetta, valore: x.tasso, testo: x.mosse ? virgola(x.tasso) : '–', dettaglio: `${x.errori} errori su ${x.mosse} mosse`, colore: 'var(--c-mist)' }))

/** Quali grafici chiede la domanda, senza intelligenza artificiale. */
export function graficiDaDomanda(domanda: string): string[] {
  const t = domanda.toLowerCase()
  const r: string[] = []
  const cad = (['bullet', 'blitz', 'rapid', 'daily'] as const).find((c) => t.includes(c))
  if (/elo|rating|punteggio/.test(t) && !/bianco|nero|colore/.test(t)) r.push(cad ? `elo:${cad}` : 'elo')
  if (/precision/.test(t)) r.push(/fase|apertura|finale|mediogioco/.test(t) ? 'fasi' : 'precisione')
  else if (/\bfas[ei]\b|finale|mediogioco/.test(t)) r.push('fasi')
  if (/vint|pers[eo]|patt|risultat/.test(t)) r.push(/come perd|perch/.test(t) ? 'sconfitte' : 'risultati')
  if (/bianco|nero|colore/.test(t)) r.push(/apertur/.test(t) ? (/nero/.test(t) ? 'aperture-nero' : 'aperture-bianco') : 'colori')
  else if (/apertur/.test(t)) r.push('aperture-bianco', 'aperture-nero')
  if (/errori|sbagli|tattic|temi/.test(t)) r.push('errori')
  if (/tempo|orologio|zeitnot/.test(t)) r.push('tempo')
  return [...new Set(r)]
}

/** Toglie dal testo i segnaposto [grafico:id] e li restituisce a parte. */
export function estraiGrafici(testo: string): { testo: string; grafici: string[] } {
  const grafici: string[] = []
  const pulito = testo.replace(/\[\s*grafico\s*:\s*([a-z0-9:_-]+)\s*\]/gi, (_, id: string) => {
    grafici.push(id.toLowerCase())
    return ''
  })
  return { testo: pulito.replace(/\n{3,}/g, '\n\n').trim(), grafici: [...new Set(grafici)] }
}

/** Per le istruzioni di Franci: i grafici che può chiedere. */
export const ELENCO_GRAFICI = [
  ...Object.entries(GRAFICI).map(([id, nome]) => `[grafico:${id}] = ${nome}`),
  ...(['bullet', 'blitz', 'rapid', 'daily'] as const).map((c) => `[grafico:elo:${c}] = rating ${NOMI_CADENZA[c].toLowerCase()}`),
].join('\n')
