import { describe, expect, it } from 'vitest'
import { PGN_CHESSCOM, PGN_LICHESS, PGN_SENZA_TAG } from '../../test/dati/esempi'
import { analizzaPgn, dividiPgn, ErroreImport, hashTesto, leggiApertura, leggiCadenza, leggiOrologio } from './pgn'

describe('dividiPgn', () => {
  it('separa più partite in un file', () => {
    const parti = dividiPgn(`${PGN_CHESSCOM}\n\n${PGN_LICHESS}\r\n`)
    expect(parti).toHaveLength(2)
    expect(parti[1]).toMatch(/^\[Event "Casual Blitz game"\]/)
  })
  it('accetta mosse senza intestazioni', () => {
    expect(dividiPgn(PGN_SENZA_TAG)).toEqual([PGN_SENZA_TAG])
    expect(dividiPgn('   \n ')).toEqual([])
    expect(dividiPgn('1. e4 e5 1-0\n1. d4 d5\n2. c4 *')).toEqual(['1. e4 e5 1-0', '1. d4 d5\n2. c4 *'])
  })
})

describe('campi del PGN', () => {
  it('legge i tempi in secondi', () => {
    expect(leggiOrologio(PGN_CHESSCOM)).toEqual([598.5, 597.2, 590, 581.1, 570, 570.9])
  })
  it('riconosce la cadenza', () => {
    expect(leggiCadenza('60')).toEqual({ cadenza: 'bullet', tempoBase: 60, incremento: 0 })
    expect(leggiCadenza('120+1')).toMatchObject({ cadenza: 'bullet' })
    expect(leggiCadenza('180')).toMatchObject({ cadenza: 'blitz' })
    expect(leggiCadenza('180+2')).toMatchObject({ cadenza: 'blitz', incremento: 2 })
    expect(leggiCadenza('600')).toMatchObject({ cadenza: 'rapid' })
    expect(leggiCadenza('1/86400')).toEqual({ cadenza: 'daily' })
    expect(leggiCadenza('-')).toEqual({ cadenza: 'rapid' })
  })
  it("ricava il nome dell'apertura", () => {
    expect(leggiApertura({ ECOUrl: 'https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation-3...c5' })).toBe('Caro Kann Defense Advance Variation')
    expect(leggiApertura({ Opening: 'Sicilian Defense: Najdorf Variation' })).toBe('Sicilian Defense: Najdorf Variation')
    expect(leggiApertura({})).toBeUndefined()
  })
  it('hash stabile', () => {
    expect(hashTesto('abc')).toBe(hashTesto('abc'))
    expect(hashTesto('abc')).not.toBe(hashTesto('abd'))
  })
})

describe('analizzaPgn', () => {
  it('partita di Chess.com', () => {
    const p = analizzaPgn(PGN_CHESSCOM, { username: 'paoloxem', ora: 1 })
    expect(p).toMatchObject({
      id: 'https://www.chess.com/game/live/987654321',
      fonte: 'chesscom',
      colore: 'w',
      avversario: 'lupo_di_mare',
      eloMio: 812,
      eloAvversario: 790,
      risultato: 'persa',
      motivo: 'per abbandono',
      cadenza: 'rapid',
      eco: 'D02',
      apertura: 'Queens Pawn Opening Zukertort Variation',
      semimosse: 6,
      data: Date.UTC(2024, 2, 5, 18, 35, 2),
    })
    expect(p.orologio).toHaveLength(6)
  })
  it('partita di Lichess: colore riconosciuto senza maiuscole, matto, amichevole', () => {
    const p = analizzaPgn(PGN_LICHESS, { username: 'paoloxem' })
    expect(p).toMatchObject({
      id: 'https://lichess.org/AbCd1234',
      fonte: 'lichess',
      colore: 'b',
      risultato: 'vinta',
      motivo: 'scacco matto',
      valutata: false,
      cadenza: 'blitz',
      apertura: "Fool's Mate",
    })
    expect(p.orologio).toBeUndefined()
  })
  it('senza intestazioni: id da hash, colore scelto a mano', () => {
    const a = analizzaPgn(PGN_SENZA_TAG, { username: 'paoloxem' })
    expect(a.id).toMatch(/^pgn:[0-9a-f]{16}$/)
    expect(a.colore).toBeNull()
    expect(a.risultato).toBe('sconosciuto')
    expect(analizzaPgn(PGN_SENZA_TAG, { username: 'x' }).id).toBe(a.id)
    const b = analizzaPgn(PGN_SENZA_TAG, { username: 'x', colore: 'b' })
    expect(b.colore).toBe('b')
    expect(b.avversario).toBe('Bianco')
  })
  it('rifiuta mosse illegali e testi vuoti', () => {
    expect(() => analizzaPgn('1. e4 e5 2. Ke3 Ke6 3. Qh8', { username: '' })).toThrow(ErroreImport)
    expect(() => analizzaPgn('[White "a"]\n\n*', { username: '' })).toThrow(ErroreImport)
  })
})
