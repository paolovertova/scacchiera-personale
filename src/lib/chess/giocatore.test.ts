import { describe, expect, it } from 'vitest'
import { coloreGiocatore } from './giocatore'

describe('coloreGiocatore', () => {
  const h = { White: 'Paoloxem', Black: 'lupo_di_mare' }
  it('trova il colore ignorando maiuscole e spazi', () => {
    expect(coloreGiocatore(h, 'paoloxem')).toBe('w')
    expect(coloreGiocatore(h, ' LUPO_DI_MARE ')).toBe('b')
  })
  it('restituisce null se lo username non c’è', () => {
    expect(coloreGiocatore(h, 'qualcuno')).toBeNull()
    expect(coloreGiocatore(h, '')).toBeNull()
    expect(coloreGiocatore({}, 'paoloxem')).toBeNull()
  })
})
