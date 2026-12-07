import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { APERTURE } from './dati'
import { sanItaliano } from '../chess/notazione'

describe('dati delle aperture', () => {
  it('dieci aperture, cinque col Bianco… o col Nero', () => {
    expect(APERTURE).toHaveLength(10)
    expect(new Set(APERTURE.map((a) => a.id)).size).toBe(10)
  })
  for (const a of APERTURE) {
    for (const v of a.vars) {
      it(`${a.name} – ${v.name}: mosse legali e un commento per mossa`, () => {
        const c = new Chess()
        const sans = v.moves.split(' ')
        for (const s of sans) expect(() => c.move(s), s).not.toThrow()
        expect(v.c).toHaveLength(sans.length)
        // la linea inizia come dice "start"
        const inizio = a.start.replace(/\d+\.\s*/g, '').split(/\s+/)
        expect(sans.slice(0, inizio.length).map(sanItaliano)).toEqual(inizio)
      })
    }
  }
})
