import { describe, expect, it, vi } from 'vitest'
import { rispostaRegole } from './rispondi'
import { descriviContesto } from './gemini'
import { domandePronte } from './contesto'

const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1'
const valuta = vi.fn(async () => [{ cp: 500, mate: null, pv: ['b5c7', 'e8d7', 'c7a8'] }])
const temi = async () => [
  { nome: 'Forchetta', quanti: 5 },
  { nome: 'Pezzo in presa', quanti: 3 },
]

describe('risposte dell’allenatore', () => {
  it('le domande pronte dipendono dalla pagina', () => {
    expect(domandePronte(null).map((d) => d.id)).toEqual(['rating', 'precisione', 'errori', 'aperture', 'allenare', 'forti', 'aiuto'])
    const p = domandePronte({ pagina: 'Puzzle', fen, segreto: true, fatti: [{ domanda: 'Di che tema è?', testo: 'Forchetta.' }] })
    expect(p[0]).toEqual({ id: 'fatto:0', testo: 'Di che tema è?' })
    expect(p[1].id).toBe('indizio')
  })
  it('risponde con le regole e Stockfish', async () => {
    const c = { pagina: 'Puzzle', fen, mioColore: 'w' as const, fatti: [{ domanda: 'Di che tema è?', testo: 'Forchetta.' }] }
    expect(await rispostaRegole('fatto:0', c, valuta, temi)).toBe('Forchetta.')
    expect(await rispostaRegole('indizio', c, valuta, temi)).toContain('cavallo')
    expect(await rispostaRegole('migliore', c, valuta, temi)).toContain('Cc7+')
    expect(await rispostaRegole('allenare', null, valuta, temi)).toContain('forchetta (5 puzzle)')
    expect(await rispostaRegole('valutazione', null, valuta, temi)).toContain('non vedo una scacchiera')
  })
  it('descrive la schermata per Gemini', () => {
    const t = descriviContesto({ pagina: 'Revisione', fen, mioColore: 'w', segreto: true }, [{ cp: 500, mate: null, pv: ['b5c7', 'e8d7'] }])
    expect(t).toContain('Tocca al Bianco')
    expect(t).toContain('1. Cc7+ Rd7')
    expect(t).toContain('segreto')
  })
})
