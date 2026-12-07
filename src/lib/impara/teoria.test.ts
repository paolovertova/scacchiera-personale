import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { TEORIA } from './teoria'

describe('teoria', () => {
  for (const l of TEORIA)
    it(`${l.titolo}: posizioni e mosse legali`, () => {
      for (const p of l.passi) {
        const c = new Chess(p.fen)
        for (const u of p.mosse ?? []) expect(() => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${l.id}: ${p.titolo} ${u}`).not.toThrow()
      }
      if (l.pratica) expect(() => new Chess(l.pratica!.fen)).not.toThrow()
    })

  it('i matti mostrati sono davvero matti e lo stallo è stallo', () => {
    const fine = (id: string, i: number) => {
      const p = TEORIA.find((l) => l.id === id)!.passi[i]
      const c = new Chess(p.fen)
      for (const u of p.mosse!) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
      return c
    }
    expect(fine('matto-donna', 2).isCheckmate()).toBe(true)
    expect(fine('matto-donna', 3).isStalemate()).toBe(true)
    expect(fine('matto-torre', 2).isCheckmate()).toBe(true)
    expect(fine('due-torri', 0).isCheckmate()).toBe(true)
  })
})
