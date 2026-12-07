import { describe, expect, it } from 'vitest'
import type { Partita } from '../../db/db'
import { calcolaStatistiche } from '../statistiche/calcola'
import { profiloGiocatore } from './profilo'

const ORA = Date.UTC(2026, 11, 7)
const GIORNO = 86_400_000

function partita(i: number, elo: number, risultato: Partita['risultato'], giorniFa: number): Partita {
  return {
    id: `p${i}`, fonte: 'chesscom', pgn: '', data: ORA - giorniFa * GIORNO, cadenza: 'blitz', valutata: true, colore: i % 2 ? 'b' : 'w',
    bianco: 'a', nero: 'b', avversario: `rivale${i}`, eloMio: elo, eloAvversario: 1200, risultato, esito: '*', apertura: 'Sicilian Defense',
    semimosse: 40, importata: 0, analizzata: 0,
  }
}

describe('profiloGiocatore', () => {
  const partite = [partita(1, 1100, 'persa', 60), partita(2, 1150, 'vinta', 40), partita(3, 1180, 'vinta', 10), partita(4, 1210, 'patta', 1)]
  const testo = profiloGiocatore({ nome: 'Paolo', utente: 'paolo99', stat: calcolaStatistiche(partite, new Map()), partite, puzzle: [], ora: ORA })

  it('dice il rating attuale, il massimo e la variazione del mese', () => {
    expect(testo).toContain('Rating Blitz: 1210 (massimo 1210, +60 nell\'ultimo mese')
  })

  it('riassume risultati e ultime partite', () => {
    expect(testo).toContain('Partite importate: 4 (vinte 2, patte 1, perse 1)')
    expect(testo).toContain('contro rivale4 (1200): patta')
    expect(testo).toContain('Giocatore: Paolo (su Chess.com: paolo99)')
  })

  it('senza partite lo dice', () => {
    expect(profiloGiocatore({ stat: calcolaStatistiche([], new Map()), partite: [], puzzle: [] })).toContain('Non ha ancora importato partite')
  })
})
