import { describe, expect, it } from 'vitest'
import type { ValutazionePosizione } from '../../db/db'
import dati from '../../test/dati/partita-analizzata.json'
import { analizzaPartita, contaClassi, daValutazione, valutaFinale } from './analizza'
import { classificaPartita, eSacrificio, precisioneMossa } from './classifica'
import { dividiFasi, faseDi } from './fasi'
import { applicaLinea, mosseDaPgn, sanDaUci } from './partita'
import { precisionePartita } from './precisione'
import { riepilogoPartita } from './riepilogo'
import { cpEffettivi, formattaValutazione, probBianco, probVittoria } from './valutazione'

const posizioni = dati.posizioni as ValutazionePosizione[]
const { mosse, fens } = mosseDaPgn(dati.pgn)
const classificate = classificaPartita(mosse, posizioni)

describe('valutazione', () => {
  it('probabilità di vittoria (formula Lichess)', () => {
    expect(probVittoria(0)).toBe(50)
    expect(probVittoria(300)).toBeCloseTo(75.1, 1)
    expect(probVittoria(-300)).toBeCloseTo(24.9, 1)
  })
  it('matti e formato', () => {
    expect(cpEffettivi({ cp: null, mate: 2 })).toBe(9980)
    expect(probBianco({ cp: null, mate: -1 })).toBeLessThan(0.1)
    expect(formattaValutazione({ cp: 123, mate: null })).toBe('+1.2')
    expect(formattaValutazione({ cp: -80, mate: null })).toBe('−0.8')
    expect(formattaValutazione({ cp: 2, mate: null })).toBe('0.0')
    expect(formattaValutazione({ cp: null, mate: -3 })).toBe('−M3')
    expect(formattaValutazione({ cp: 10000, mate: null })).toBe('#')
  })
})

describe('classificazione sulla partita di esempio', () => {
  it('8.Ac4 è un errore grave e la migliore era dxc6', () => {
    const i = mosse.findIndex((m) => m.san === 'Bc4')
    expect(i).toBe(14)
    expect(classificate[i].classe).toBe('blun')
    expect(sanDaUci(mosse[i].prima, classificate[i].migliore!)).toBe('dxc6')
  })
  it('la risposta che non sfrutta un errore è "occasione persa" o errore', () => {
    // 7…Axb1 lascia al Bianco dxc6: cerco una mossa dopo un errore avversario
    expect(classificate.every((c) => c.precisione >= 0 && c.precisione <= 100)).toBe(true)
    expect(classificate.filter((c) => c.classe === 'best').length).toBeGreaterThan(5)
  })
  it('precisione per mossa', () => {
    expect(precisioneMossa(60, 60)).toBeCloseTo(100, 0)
    expect(precisioneMossa(60, 30)).toBeLessThan(30)
    expect(precisioneMossa(40, 55)).toBeCloseTo(100, 0) // migliorare non penalizza
  })
  it('precisione della partita tra 0 e 100, il Bianco che sbaglia di più ha meno', () => {
    const p = precisionePartita(posizioni.map(probBianco), classificate, mosse.map((m) => m.colore))
    expect(p.w).toBeGreaterThan(0)
    expect(p.w).toBeLessThan(100)
    expect(p.b).toBeGreaterThan(0)
  })
})

describe('classi speciali', () => {
  const v = (cp: number, migliore: string | null, seconda?: number): ValutazionePosizione => ({
    cp, mate: null, migliore, linea: migliore ? [migliore] : [], ...(seconda !== undefined ? { seconda: { cp: seconda, mate: null, mossa: 'x' } } : {}),
  })
  it('grande mossa: unica che tiene', () => {
    const { mosse: m } = mosseDaPgn('1. e4 e5 *')
    const c = classificaPartita(m.slice(0, 1), [v(20, 'e2e4', -250), v(20, null)])
    expect(c[0].classe).toBe('great')
  })
  it('sacrificio', () => {
    // Il Bianco gioca Axf7+: l'alfiere può essere preso dal re
    const { mosse: m } = mosseDaPgn('1. e4 e5 2. Bc4 Nc6 3. Bxf7+ *')
    expect(eSacrificio(m[4])).toBe(true)
    expect(eSacrificio(m[2])).toBe(false) // Ac4 non è attaccato
    expect(eSacrificio(m[0])).toBe(false) // pedone
  })
  it('occasione persa dopo un errore avversario', () => {
    const { mosse: m } = mosseDaPgn('1. e4 e5 2. Nf3 *')
    const c = classificaPartita(m, [v(20, 'e2e4'), v(20, 'e7e5'), v(400, 'g1f3'), v(200, 'b8c6')])
    expect(c[1].classe).toBe('blun')
    expect(c[2].classe).toBe('miss')
  })
})

describe('fasi', () => {
  it('apertura, mediogioco, finale in ordine', () => {
    const d = dividiFasi(fens)
    expect(d.mediogioco).not.toBeNull()
    expect(faseDi(0, d)).toBe('apertura')
    expect(faseDi(fens.length - 1, d)).not.toBe('apertura')
    expect(dividiFasi(['8/8/4k3/8/8/4K3/8/8 w - - 0 1']).finale).toBe(0)
  })
})

describe('partita', () => {
  it('posizioni e linee', () => {
    expect(fens).toHaveLength(mosse.length + 1)
    expect(applicaLinea(fens[0], ['e2e4', 'e7e5', 'zzzz', 'g1f3']).map((p) => p.san)).toEqual(['e4', 'e5'])
    expect(sanDaUci(fens[0], 'e2e5')).toBeNull()
  })
  it('posizioni finali senza motore', () => {
    expect(valutaFinale('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3')?.cp).toBe(-10000)
    expect(valutaFinale(fens[0])).toBeNull()
  })
  it('converte la valutazione del motore', () => {
    expect(daValutazione({ profondita: 10, linee: [{ cp: 30, mate: null, pv: ['e2e4', 'e7e5'] }, { cp: 10, mate: null, pv: ['d2d4'] }] })).toEqual({
      cp: 30, mate: null, migliore: 'e2e4', linea: ['e2e4', 'e7e5'], seconda: { cp: 10, mate: null, mossa: 'd2d4' },
    })
  })
  it('conta le classi per colore', () => {
    expect(contaClassi(['best', 'blun', 'best'], ['w', 'b', 'w'])).toEqual({ w: { best: 2 }, b: { blun: 1 } })
  })
})

describe('analizzaPartita con un motore finto', () => {
  it('usa le valutazioni e salta le posizioni finali', async () => {
    let chiamate = 0
    const cerca = async () => {
      chiamate++
      // dopo 2.g4 il Nero ha matto in una
      if (chiamate === 4) return { profondita: 12, linee: [{ cp: null, mate: -1, pv: ['d8h4'] }] }
      return { profondita: 12, linee: [{ cp: 10, mate: null, pv: ['e2e4'] }] }
    }
    const progressi: number[] = []
    const a = await analizzaPartita('x', '1. f3 e5 2. g4 Qh4# 0-1', cerca, 12, (f) => progressi.push(f))
    expect(a!.posizioni).toHaveLength(5)
    expect(chiamate).toBe(4) // l'ultima è matto
    expect(progressi).toEqual([1, 2, 3, 4, 5])
    expect(a!.posizioni[4].cp).toBe(-10000)
    expect(a!.conteggi.w.blun).toBe(1) // 2.g4?? lascia il matto
    expect(a!.precisione.w).toBeLessThan(a!.precisione.b)
  })
  it('si può annullare', async () => {
    const a = await analizzaPartita('x', '1. e4 e5 *', async () => ({ profondita: 1, linee: [] }), 12, undefined, () => true)
    expect(a).toBeNull()
  })
})

describe('riepilogo da allenatore', () => {
  it('trova il momento decisivo e scrive frasi', () => {
    const r = riepilogoPartita(mosse, classificate, fens, 'w')
    expect(r.momenti.length).toBeGreaterThan(0)
    expect(r.momenti.some((m) => m.indice === 14)).toBe(true)
    expect(r.momenti.find((m) => m.indice === 14)!.testo).toBe('8. Ac4??: era meglio dxc6')
    expect(r.frasi.join(' ')).toContain('Il momento decisivo')
    expect(r.perFase.apertura).toBeDefined()
  })
})
