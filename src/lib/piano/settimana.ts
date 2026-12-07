import { db, type Analisi } from '../../db/db'
import { TEORIA } from '../impara/teoria'
import { calcolaResoconto } from '../statistiche/resoconto'
import { chiaveAttivita, vuota, type Attivita } from './attivita'
import { fatto, generaPiano, giorniSettimana, lunediDi, type Obiettivo, type Piano } from './piano'

const chiavePiano = (lunedi: string) => `piano:${lunedi}`

/** Lezioni di Impara collegate ai tuoi punti deboli, in ordine di priorità (senza doppioni). */
async function lezioniDeboli(): Promise<{ id: string; titolo: string }[]> {
  const [partite, analisi, puzzle] = await Promise.all([db.partite.toArray(), db.analisi.toArray(), db.puzzle.toArray()])
  const r = calcolaResoconto(partite, new Map(analisi.map((a) => [a.partitaId, a] as [string, Analisi])), puzzle)
  const lezioni = [...r.errori.map((e) => e.lezione), ...r.deboli.map((d) => d.lezione)]
  const viste = new Set<string>()
  const out: { id: string; titolo: string }[] = []
  for (const l of lezioni) {
    const id = l?.percorso.match(/^\/impara\/([^/]+)$/)?.[1]
    if (id && !viste.has(id)) {
      viste.add(id)
      out.push({ id, titolo: l!.titolo })
    }
  }
  return out
}

/** Lezioni di teoria già fatte (in qualsiasi giorno). */
async function teoriaFatta(): Promise<Set<string>> {
  const righe = await db.meta.where('chiave').startsWith('attivita:').toArray()
  return new Set(righe.flatMap((r) => (r.valore as Partial<Attivita>).teoria ?? []))
}

/** Prossime lezioni di teoria da fare: una di finali e una di mediogioco. */
async function prossimaTeoria() {
  const fatte = await teoriaFatta()
  const prossima = (g: 'finali' | 'mediogioco') => {
    const l = TEORIA.find((t) => t.gruppo === g && !fatte.has(t.id)) ?? TEORIA.find((t) => t.gruppo === g)!
    return { id: l.id, titolo: l.titolo }
  }
  return [prossima('finali'), prossima('mediogioco')]
}

/** Il piano salvato per la settimana (solo lettura: si può usare dentro useLiveQuery). */
export async function leggiPiano(ora = Date.now()): Promise<Piano | null> {
  return ((await db.meta.get(chiavePiano(lunediDi(ora))))?.valore as Piano | undefined) ?? null
}

/** Il piano della settimana: creato il primo giorno in cui lo guardi e poi fisso fino a domenica. */
export async function pianoDellaSettimana(ora = Date.now(), rifai = false): Promise<Piano> {
  const lunedi = lunediDi(ora)
  const salvato = (await db.meta.get(chiavePiano(lunedi)))?.valore as Piano | undefined
  if (salvato && !rifai) return salvato
  const piano = generaPiano(
    {
      lunedi,
      lezioni: await lezioniDeboli(),
      teoria: await prossimaTeoria(),
      conPuzzle: (await db.puzzle.count()) > 0,
      conAperture: (await db.ripassiAperture.count()) > 0,
    },
    ora,
  )
  await db.meta.put({ chiave: chiavePiano(lunedi), valore: piano })
  return piano
}

export interface GiornoPiano {
  data: string
  obiettivi: (Obiettivo & { fatti: number })[]
  completo: boolean
}

/** Il piano con le caselle spuntate in base a quello che hai fatto ogni giorno. */
export async function statoPiano(piano: Piano): Promise<GiornoPiano[]> {
  const date = giorniSettimana(piano.lunedi)
  const attivita = await Promise.all(date.map(async (d) => ({ ...vuota(), ...((await db.meta.get(chiaveAttivita(d)))?.valore as Partial<Attivita> | undefined) })))
  const [a, m, g] = piano.lunedi.split('-').map(Number)
  const inizio = new Date(a, m - 1, g).getTime()
  const partite = await db.partite.where('data').between(inizio, inizio + 7 * 86_400_000).toArray()
  const perGiorno = date.map((_, i) => partite.filter((p) => p.data >= inizio + i * 86_400_000 && p.data < inizio + (i + 1) * 86_400_000).length)
  return date.map((data, i) => {
    const obiettivi = piano.giorni[i].map((o) => ({ ...o, fatti: fatto(o, attivita[i], perGiorno[i]) }))
    return { data, obiettivi, completo: obiettivi.every((o) => o.fatti >= o.quanti) }
  })
}
