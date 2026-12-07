import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import errori from '../../test/dati/errori-reali.json'
import { spiegaMossa, type DatiMossa } from './spiega'
import { mattoSullaTraversa, trovaForchetta, trovaLinea } from './temi'
import { nomePezzo, elenco } from './geometria'

// Posizioni reali valutate da Stockfish 19 (profondità 16): vedi src/test/dati/errori-reali.json
const caso = (nome: string): DatiMossa => {
  const e = errori.find((x) => x.nome === nome)
  if (!e) throw new Error(`caso mancante: ${nome}`)
  return { fenPrima: e.fenPrima, uci: e.uci, prima: e.prima, dopo: e.dopo }
}
const testo = (s: { frasi: string[] }) => s.frasi.join(' ')

describe('spiegaMossa su errori reali', () => {
  it('matto del barbiere concesso', () => {
    const s = spiegaMossa(caso('barbiere'))
    expect(s.temi).toContain('matto')
    expect(testo(s)).toContain('scacco matto: Dxf7#')
    expect(s.consiglio).toBeTruthy()
  })

  it('alfiere appena mosso in presa', () => {
    const s = spiegaMossa(caso('alfiere-in-presa'))
    expect(s.temi[0]).toBe('pezzoInPresa')
    expect(testo(s)).toContain('L’alfiere in b4 che hai appena mosso resta in presa')
    expect(testo(s)).toContain('lo cattura con cxb4')
    expect(testo(s)).toContain('perdi un pezzo')
  })

  it('donna avversaria non presa', () => {
    const s = spiegaMossa(caso('donna-non-presa'))
    expect(s.temi).toEqual(['catturaMancata'])
    expect(testo(s)).toBe('Con Cxg5 potevi prendere la donna in g5.')
  })

  it('matto in una non visto (e donna lasciata in presa)', () => {
    const s = spiegaMossa(caso('matto-non-visto'))
    expect(s.temi).toContain('mattoMancato')
    expect(s.temi).toContain('pezzoInPresa')
    expect(testo(s)).toContain('la cattura con Cxh5') // pronome femminile per la donna
    expect(testo(s)).toContain('C’era scacco matto: Dxf7#!')
  })

  it('matto sulla traversa', () => {
    const s = spiegaMossa(caso('traversa'))
    expect(s.temi).toEqual(['matto', 'primaTraversa'])
    expect(testo(s)).toContain('Td8#')
    expect(s.consiglio).toContain('casa di fuga')
  })

  it('forchetta di cavallo su re e torre', () => {
    const s = spiegaMossa(caso('forchetta'))
    expect(s.temi[0]).toBe('forchetta')
    expect(testo(s)).toContain('Cc2+: una forchetta che attacca il re e la torre in a1')
    expect(testo(s)).toContain('perdi una torre')
  })

  it('infilata con la torre: re e donna sulla stessa traversa', () => {
    const s = spiegaMossa(caso('infilata-torre'))
    expect(s.temi[0]).toBe('infilata')
    expect(testo(s)).toContain('prende la donna in a4')
    expect(testo(s)).toContain('perdi la donna')
  })

  it('donna regalata', () => {
    const s = spiegaMossa(caso('donna-regalata'))
    expect(s.temi[0]).toBe('pezzoInPresa')
    expect(testo(s)).toContain('La donna in d4 che hai appena mosso resta in presa')
  })

  it('imprecisione senza tema: suggerisce la mossa migliore', () => {
    const s = spiegaMossa(caso('fried-liver'))
    expect(s.temi).toEqual([])
    expect(testo(s)).toContain('Era meglio Ca5')
    expect(s.consiglio).toBeUndefined()
  })

  it('ogni caso produce almeno una frase', () => {
    for (const e of errori) expect(spiegaMossa(caso(e.nome)).frasi.length, e.nome).toBeGreaterThan(0)
  })
})

describe('rilevatori di temi', () => {
  it('trova l’inchiodatura dell’alfiere sul cavallo davanti al re', () => {
    const c = new Chess('4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1')
    const l = trovaLinea(c, 'b5')
    expect(l?.tipo).toBe('inchiodatura')
    expect(l?.davanti.casa).toBe('c6')
    expect(l?.dietro.tipo).toBe('k')
  })

  it('non segnala un pezzo di valore minore dietro', () => {
    // torre in c6 davanti a un pedone in d7: non è né inchiodatura né infilata
    const c = new Chess('4k3/3p4/2r5/1B6/8/8/8/4K3 b - - 0 1')
    expect(trovaLinea(c, 'b5')).toBeNull()
  })

  it('forchetta solo con due bersagli di valore', () => {
    const c = new Chess('4k3/8/8/8/8/8/2n5/R3K3 w - - 0 1')
    expect(trovaForchetta(c, 'c2')?.map((b) => b.casa).sort()).toEqual(['a1', 'e1'])
  })

  it('matto sulla traversa riconosciuto solo con il re in fondo', () => {
    expect(mattoSullaTraversa('3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1')).toBe(true)
    expect(mattoSullaTraversa('6k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1')).toBe(false)
  })

  it('nomi in italiano con articolo', () => {
    expect(nomePezzo('b', 'e2')).toBe('l’alfiere in e2')
    expect(nomePezzo('q', 'd1')).toBe('la donna in d1')
    expect(elenco(['a', 'b', 'c'])).toBe('a, b e c')
  })
})
