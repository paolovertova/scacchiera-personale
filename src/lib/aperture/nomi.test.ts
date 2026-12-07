import { describe, expect, it } from 'vitest'
import { traduciApertura } from './nomi'

describe('traduciApertura', () => {
  it.each([
    ['Caro Kann Defense Advance Variation', 'Difesa Caro-Kann: variante di spinta'],
    ['Sicilian Defense: Najdorf Variation', 'Difesa Siciliana: variante Najdorf'],
    ['Queens Pawn Opening Zukertort Variation', 'Apertura di pedone di donna: variante Zukertort'],
    ["Queen's Gambit Declined", 'Gambetto di Donna rifiutato'],
    ['Italian Game', 'Partita Italiana'],
    ['Ruy Lopez Opening Morphy Defense', 'Partita Spagnola: difesa Morphy'],
    ['Slav Defense: Exchange Variation', 'Difesa Slava: variante di cambio'],
  ])('%s', (en, it_) => expect(traduciApertura(en)).toBe(it_))
  it('è idempotente', () => {
    expect(traduciApertura('Difesa Caro-Kann: variante di spinta')).toBe('Difesa Caro-Kann: variante di spinta')
  })
})
