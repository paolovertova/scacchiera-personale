import { segnaPuzzle } from '../piano/attivita'
import { db, type Puzzle } from '../../db/db'
import { classificaPartita } from '../analisi/classifica'
import { mosseDaPgn } from '../analisi/partita'
import { temiPartita } from '../spiegazioni/partita'
import { generaPuzzle } from './genera'
import { aggiornaSm2, qualitaPuzzle } from './sm2'

/**
 * Crea i puzzle di una partita analizzata, se si sa con che colore giocavo.
 * I puzzle già esistenti non vengono toccati (si perderebbe il loro ripasso).
 */
export async function creaPuzzlePartita(partitaId: string): Promise<number> {
  const [partita, analisi] = await Promise.all([db.partite.get(partitaId), db.analisi.get(partitaId)])
  if (!partita || !analisi || !partita.colore) return 0
  const { mosse } = mosseDaPgn(partita.pgn)
  const classificate = classificaPartita(mosse, analisi.posizioni)
  const temi = analisi.temi ?? temiPartita(mosse, analisi.posizioni, classificate.map((c) => c.classe))
  const nuovi = generaPuzzle(partitaId, partita.colore, mosse, analisi.posizioni, classificate, temi)
  let aggiunti = 0
  await db.transaction('rw', db.puzzle, db.analisi, async () => {
    const esistenti = new Set((await db.puzzle.where('partitaId').equals(partitaId).primaryKeys()) as string[])
    const daAggiungere = nuovi.filter((p) => !esistenti.has(p.id))
    await db.puzzle.bulkAdd(daAggiungere)
    aggiunti = daAggiungere.length
    await db.analisi.update(partitaId, { puzzleGenerati: true, ...(analisi.temi ? {} : { temi }) })
  })
  return aggiunti
}

/** Crea i puzzle per tutte le partite analizzate che non li hanno ancora (es. analizzate nella Fase 3). */
export async function creaPuzzleMancanti(): Promise<number> {
  const daFare = await db.analisi.filter((a) => !a.puzzleGenerati).primaryKeys()
  let totale = 0
  for (const id of daFare) totale += await creaPuzzlePartita(id as string)
  return totale
}

/** Puzzle da ripassare oggi: prima i più in ritardo, al massimo `limite`. */
export async function puzzleDaRipassare(limite: number, ora = Date.now()): Promise<Puzzle[]> {
  return db.puzzle.where('scadenza').belowOrEqual(ora).limit(limite).toArray()
}

export async function contaDaRipassare(ora = Date.now()): Promise<number> {
  return db.puzzle.where('scadenza').belowOrEqual(ora).count()
}

/** Salva l'esito di un tentativo e programma il prossimo ripasso. Restituisce i giorni di attesa. */
export async function registraTentativo(id: string, e: { errori: number; aiuti: number; soluzioneVista: boolean }, ora = Date.now()): Promise<number> {
  const p = await db.puzzle.get(id)
  if (!p) return 0
  const s = aggiornaSm2(p, qualitaPuzzle(e), ora)
  const risolto = !e.soluzioneVista && e.errori === 0
  await db.puzzle.update(id, { ...s, tentativi: (p.tentativi ?? 0) + 1, risolti: (p.risolti ?? 0) + (risolto ? 1 : 0), ultimoTentativo: ora })
  await segnaPuzzle() // per il piano d'allenamento
  return s.intervallo
}
