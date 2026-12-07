import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { LEZIONI } from './lezioni'

const gioca = (c: Chess, uci: string) => c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })

describe('lezioni', () => {
  it('ogni lezione ha esercizi propri o un pacchetto di Lichess, e id diversi', () => {
    expect(LEZIONI.length).toBeGreaterThanOrEqual(25)
    for (const l of LEZIONI) expect(l.esercizi.length + l.pacchetti.length, l.id).toBeGreaterThan(0)
    expect(new Set(LEZIONI.map((l) => l.id)).size).toBe(LEZIONI.length)
  })

  it('i pacchetti usati esistono nell’elenco dei temi scaricati', async () => {
    const temi = (await import('./temi-lichess.json')).default as string[]
    for (const l of LEZIONI) for (const p of l.pacchetti) expect(temi, `${l.id} ${p}`).toContain(p)
  })
  for (const l of LEZIONI) {
    it(`${l.titolo}: esempio ed esercizi legali`, () => {
      const c = new Chess(l.esempio?.fen)
      for (const [da, a] of l.esempio?.mosse ?? []) expect(() => c.move({ from: da, to: a }), `${da}${a}`).not.toThrow()
      for (const e of l.esercizi) {
        const p = new Chess(e.fen)
        expect(e.soluzione.length % 2, e.id).toBe(1)
        for (const u of e.soluzione) expect(() => gioca(p, u), `${e.id} ${u}`).not.toThrow()
        if (e.ultima) {
          // la mossa precedente porta davvero a questa posizione? (solo controllo di casa d'arrivo)
          expect(new Chess(e.fen).get(e.ultima.slice(2, 4) as never), e.id).toBeTruthy()
        }
      }
    })
  }
})

describe('puzzle di Lichess', async () => {
  const { esercizioDaLichess } = await import('./lichess')
  it('la posizione è quella dopo initialPly + 1 semimosse', () => {
    // 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6?? (initialPly = 5): soluzione Qxf7#
    const e = esercizioDaLichess({
      game: { pgn: 'e4 e5 Bc4 Nc6 Qh5 Nf6' },
      puzzle: { id: 'abc', rating: 900, solution: ['h5f7'], themes: ['mateIn1'], initialPly: 5 },
    })
    expect(e?.fen).toBe('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4')
    expect(e?.ultima).toBe('g8f6')
  })
  it('null se la soluzione non è legale', () => {
    expect(esercizioDaLichess({ game: { pgn: 'e4 e5' }, puzzle: { id: 'x', rating: 1, solution: ['a1a8'], themes: [], initialPly: 1 } })).toBeNull()
  })
})
