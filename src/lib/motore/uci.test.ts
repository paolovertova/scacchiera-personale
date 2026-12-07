import { describe, expect, it } from 'vitest'
import { leggiBestmove, leggiInfo } from './uci'

describe('leggiInfo', () => {
  const riga = 'info depth 15 seldepth 20 multipv 2 score cp 34 nodes 12345 nps 99 hashfull 1 time 50 pv e2e4 e7e5 g1f3'
  it('legge profondità, multipv, valutazione e linea', () => {
    expect(leggiInfo(riga, 'w')).toEqual({ profondita: 15, multipv: 2, linea: { cp: 34, mate: null, pv: ['e2e4', 'e7e5', 'g1f3'] } })
  })
  it('col Nero al tratto inverte il segno', () => {
    expect(leggiInfo(riga, 'b')?.linea.cp).toBe(-34)
    expect(leggiInfo('info depth 9 score mate 3 pv d8h4', 'b')?.linea).toEqual({ cp: null, mate: -3, pv: ['d8h4'] })
  })
  it('ignora righe senza valutazione o parziali', () => {
    expect(leggiInfo('info string NNUE evaluation using nn.nnue', 'w')).toBeNull()
    expect(leggiInfo('info depth 10 currmove e2e4 currmovenumber 1', 'w')).toBeNull()
    expect(leggiInfo('info depth 12 score cp 20 lowerbound nodes 1 pv e2e4', 'w')).toBeNull()
  })
})

describe('leggiBestmove', () => {
  it('estrae la mossa', () => {
    expect(leggiBestmove('bestmove e7e8q ponder a2a1')).toBe('e7e8q')
    expect(leggiBestmove('bestmove (none)')).toBe('(none)')
    expect(leggiBestmove('readyok')).toBeNull()
  })
})
