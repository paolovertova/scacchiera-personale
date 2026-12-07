import { describe, expect, it } from 'vitest'
import type { Analisi, Partita } from '../../db/db'
import dati from '../../test/dati/partita-analizzata.json'
import { mosseDaPgn } from '../analisi/partita'
import { calcolaStatistiche, famigliaApertura, frasiOrologio, mieMosse, riepilogoSettimana } from './calcola'

const GIORNO = 86_400_000
const base = (over: Partial<Partita>): Partita =>
  ({
    id: 'x', fonte: 'pgn', pgn: dati.pgn, data: 10 * GIORNO, cadenza: 'blitz', valutata: true, colore: 'w', bianco: 'io', nero: 'lui',
    avversario: 'lui', risultato: 'vinta', esito: '1-0', semimosse: 28, importata: 0, analizzata: 0, ...over,
  }) as Partita

// orologio finto: 180 s base, ogni mia mossa costa 3 s, quelle dell'avversario 5 s
const orologio = Array.from({ length: mosseDaPgn(dati.pgn).mosse.length }, (_, i) => (i % 2 === 0 ? 180 - 3 * (i / 2 + 1) + 2 * (i / 2) + 0 : 200 - 5 * ((i + 1) / 2)))
const analisi: Analisi = { partitaId: 'a', profondita: 15, posizioni: dati.posizioni as never, precisione: { w: 74.5, b: 65.8 }, conteggi: { w: {}, b: {} }, creata: 1 }

describe('statistiche', () => {
  const partite = [
    base({ id: 'a', analizzata: 1, orologio, tempoBase: 180, incremento: 2, apertura: 'Difesa Slava: variante di scambio', eloMio: 1500 }),
    base({ id: 'b', colore: 'b', risultato: 'persa', esito: '1-0', motivo: 'per tempo', apertura: 'Difesa Slava', data: 11 * GIORNO, eloMio: 1490 }),
    base({ id: 'c', colore: 'w', risultato: 'patta', esito: '1/2-1/2', apertura: 'Partita Italiana', data: 12 * GIORNO, eloMio: 1495 }),
    base({ id: 'd', colore: null }), // colore sconosciuto: esclusa
  ]
  const s = calcolaStatistiche(partite, new Map([['a', analisi]]))

  it('risultati, colori e aperture', () => {
    expect(s.partite).toBe(3)
    expect(s.risultati).toEqual({ vinte: 1, patte: 1, perse: 1 })
    expect(s.perColore.w).toEqual({ partite: 2, punteggio: 75 })
    expect(s.perColore.b.punteggio).toBe(0)
    expect(s.aperture.find((a) => a.nome === 'Difesa Slava' && a.colore === 'w')?.partite).toBe(1)
    expect(s.motiviSconfitta).toEqual([{ motivo: 'per tempo', volte: 1 }])
    expect(s.elo.blitz?.map((x) => x.elo)).toEqual([1500, 1490, 1495])
    expect(famigliaApertura('Difesa Siciliana: Najdorf')).toBe('Difesa Siciliana')
  })

  it('analisi: precisione, fasi e temi ricorrenti', () => {
    expect(s.analizzate).toBe(1)
    expect(s.precisioneMedia).toBe(74.5)
    expect(s.perFase.apertura.partite).toBe(1)
    expect(s.ricorrenti.map((r) => r.tema)).toContain('catturaMancata')
  })

  it('orologio: tempo speso per mossa con incremento', () => {
    const mie = mieMosse(partite[0], analisi)
    const n = Math.ceil(orologio.length / 2)
    expect(mie).toHaveLength(n)
    expect(mie[0].speso).toBe(3) // prima mossa: 180 → 177
    expect(mie[1].speso).toBe(3) // 177 → 176, +2 di incremento
    const totale = s.tempoRimasto.reduce((n, f) => n + f.mosse, 0)
    expect(totale).toBe(n)
    expect(s.velocita[1].mosse).toBe(n) // tutte tra 2 e 5 secondi
    expect(s.conOrologio).toBe(1)
  })

  it('frasi sull’orologio quando in zeitnot si sbaglia di più', () => {
    const f = (mosse: number, errori: number) => ({ etichetta: '', mosse, errori, tasso: (errori / mosse) * 100 })
    const frasi = frasiOrologio({ tempoRimasto: [f(100, 2), f(50, 2), f(20, 1), f(20, 4)], velocita: [f(10, 0), f(10, 0), f(10, 0), f(10, 0), f(10, 0)] })
    expect(frasi[0]).toContain('meno del 10% del tempo sbagli 10,0 volte di più')
  })

  it('riepilogo della settimana', () => {
    const r = riepilogoSettimana(partite, new Map([['a', analisi]]), [{ ultimoTentativo: 12 * GIORNO } as never], 13 * GIORNO)
    expect(r.questa).toMatchObject({ partite: 3, vinte: 1, patte: 1, perse: 1, precisione: 74.5, puzzle: 1 })
    expect(r.precedente.partite).toBe(0)
  })
})
