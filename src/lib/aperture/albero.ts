import { segnaApertura } from '../piano/attivita'
import { Chess } from 'chess.js'
import { db, type Partita, type RipassoApertura } from '../../db/db'
import { aggiornaSm2, nuovoSm2 } from '../puzzle/sm2'
import { APERTURE, type Apertura } from './dati'

export const mosseVariante = (a: Apertura, v: number) => a.vars[v].moves.split(' ')

/** Le continuazioni della teoria dopo le mosse giocate (SAN inglesi), con le varianti che le contengono. */
export function continuazioni(a: Apertura, giocate: string[]): { san: string; varianti: number[] }[] {
  const mappa = new Map<string, number[]>()
  a.vars.forEach((_, v) => {
    const m = mosseVariante(a, v)
    if (m.length <= giocate.length) return
    if (giocate.every((s, i) => m[i] === s)) mappa.set(m[giocate.length], [...(mappa.get(m[giocate.length]) ?? []), v])
  })
  return [...mappa.entries()].map(([san, varianti]) => ({ san, varianti }))
}

/**
 * Risposta dell'avversario nell'albero delle varianti: preferisce la variante che si sta studiando,
 * ma con `varia` può deviare su un'altra variante dell'apertura con la stessa storia.
 */
export function rispostaAvversario(a: Apertura, giocate: string[], preferita: number, varia: boolean, caso = Math.random): { san: string; variante: number } | null {
  const opzioni = continuazioni(a, giocate)
  if (!opzioni.length) return null
  if (varia && opzioni.length > 1) {
    const o = opzioni[Math.floor(caso() * opzioni.length)]
    return { san: o.san, variante: o.varianti.includes(preferita) ? preferita : o.varianti[0] }
  }
  const o = opzioni.find((x) => x.varianti.includes(preferita)) ?? opzioni[0]
  return { san: o.san, variante: o.varianti.includes(preferita) ? preferita : o.varianti[0] }
}

export interface Deviazione {
  aperturaId: string
  variante: number
  semimossa: number // indice della mossa in cui sono uscito dalla teoria
  giocata: string // SAN inglese
  teoria: string // SAN inglese
  partite: string[] // id delle partite
}

/**
 * Repertorio: confronta le mie partite con le linee studiate e trova dove esco dalla teoria
 * con una MIA mossa (se devia l'avversario non è un errore mio). Servono almeno 2 semimosse in teoria.
 */
export function deviazioniRepertorio(partite: Pick<Partita, 'id' | 'pgn' | 'colore'>[]): Deviazione[] {
  const gruppi = new Map<string, Deviazione>()
  for (const p of partite) {
    if (!p.colore) continue
    let sans: string[]
    try {
      const c = new Chess()
      c.loadPgn(p.pgn)
      sans = c.history().slice(0, 30)
    } catch {
      continue
    }
    // la variante (del mio colore) che segue più a lungo la partita
    let migliore: { a: Apertura; v: number; n: number } | null = null
    for (const a of APERTURE) {
      if (a.side !== p.colore) continue
      a.vars.forEach((_, v) => {
        const m = mosseVariante(a, v)
        let n = 0
        while (n < m.length && n < sans.length && m[n] === sans[n]) n++
        if (!migliore || n > migliore.n) migliore = { a, v, n }
      })
    }
    if (!migliore) continue
    const { a, v, n } = migliore as { a: Apertura; v: number; n: number }
    const teoria = mosseVariante(a, v)
    if (n < 2 || n >= teoria.length || n >= sans.length) continue
    const mia = (n % 2 === 0 ? 'w' : 'b') === p.colore
    if (!mia) continue
    // se la mossa giocata è teoria di un'altra variante della stessa apertura, va bene
    if (continuazioni(a, sans.slice(0, n)).some((o) => o.san === sans[n])) continue
    const chiave = `${a.id}:${v}:${n}:${sans[n]}`
    const g = gruppi.get(chiave) ?? { aperturaId: a.id, variante: v, semimossa: n, giocata: sans[n], teoria: teoria[n], partite: [] }
    g.partite.push(p.id)
    gruppi.set(chiave, g)
  }
  return [...gruppi.values()].sort((x, y) => y.partite.length - x.partite.length || x.semimossa - y.semimossa)
}

// --- Ripasso delle varianti (SM-2) ---

export const idRipasso = (aperturaId: string, variante: number) => `${aperturaId}:${variante}`

/** Qualità del ripasso di una variante dagli errori fatti nell'allenamento. */
export const qualitaVariante = (errori: number, aiuti: number) => (errori === 0 && aiuti === 0 ? 5 : errori === 0 ? 4 : errori === 1 ? 3 : 2)

export async function registraVariante(aperturaId: string, variante: number, errori: number, aiuti: number, ora = Date.now()): Promise<RipassoApertura> {
  const id = idRipasso(aperturaId, variante)
  const prima = (await db.ripassiAperture.get(id)) ?? { id, ...nuovoSm2(ora) }
  const dopo: RipassoApertura = { id, ...aggiornaSm2(prima, qualitaVariante(errori, aiuti), ora) }
  await db.ripassiAperture.put(dopo)
  await segnaApertura() // per il piano d'allenamento
  return dopo
}

/** Una variante è "imparata" quando l'ultimo ripasso è andato bene (al massimo un errore). */
export const imparata = (r?: RipassoApertura) => !!r && r.ripetizioni >= 1

export async function variantiDaRipassare(ora = Date.now()): Promise<RipassoApertura[]> {
  return db.ripassiAperture.where('scadenza').belowOrEqual(ora).toArray()
}

/** "carokann:1" → apertura e variante (null se i dati sono cambiati). */
export function daIdRipasso(id: string): { a: Apertura; v: number } | null {
  const [aid, v] = id.split(':')
  const a = APERTURE.find((x) => x.id === aid)
  return a && a.vars[Number(v)] ? { a, v: Number(v) } : null
}
