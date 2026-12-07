import { db } from '../../db/db'

/**
 * Cosa hai fatto in un giorno, per spuntare da sole le caselle del piano d'allenamento.
 * Salvato in meta («attivita:2026-12-07»), così viaggia con la sincronizzazione.
 */
export interface Attivita {
  puzzle: number
  /** Esercizi fatti per lezione di Impara (id lezione → quanti). */
  esercizi: Record<string, number>
  /** Lezioni di teoria finite (lette fino all'ultimo passo). */
  teoria: string[]
  /** Varianti di apertura ripassate. */
  aperture: number
  /** Partite riviste (aperte con l'analisi). */
  riviste: string[]
}

export const vuota = (): Attivita => ({ puzzle: 0, esercizi: {}, teoria: [], aperture: 0, riviste: [] })

/** «2026-12-07» nel fuso del dispositivo. */
export function giornoDi(d: Date | number): string {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const chiaveAttivita = (giorno: string) => `attivita:${giorno}`

export async function leggiAttivita(giorno: string): Promise<Attivita> {
  return { ...vuota(), ...((await db.meta.get(chiaveAttivita(giorno)))?.valore as Partial<Attivita> | undefined) }
}

/** Aggiorna l'attività di oggi (o del giorno indicato). Non fa mai fallire chi la chiama. */
export async function registraAttivita(cambia: (a: Attivita) => void, quando: Date | number = Date.now()) {
  try {
    const chiave = chiaveAttivita(giornoDi(quando))
    await db.transaction('rw', db.meta, async () => {
      const a = { ...vuota(), ...((await db.meta.get(chiave))?.valore as Partial<Attivita> | undefined) }
      cambia(a)
      await db.meta.put({ chiave, valore: a })
    })
  } catch {
    /* l'attività serve solo al piano: se non si salva pazienza */
  }
}

const aggiungi = (lista: string[], x: string) => (lista.includes(x) ? lista : [...lista, x])
export const segnaPuzzle = () => registraAttivita((a) => void a.puzzle++)
export const segnaEsercizio = (lezione: string) => registraAttivita((a) => void (a.esercizi[lezione] = (a.esercizi[lezione] ?? 0) + 1))
export const segnaTeoria = (id: string) => registraAttivita((a) => void (a.teoria = aggiungi(a.teoria, id)))
export const segnaApertura = () => registraAttivita((a) => void a.aperture++)
export const segnaRevisione = (partita: string) => registraAttivita((a) => void (a.riviste = aggiungi(a.riviste, partita)))
