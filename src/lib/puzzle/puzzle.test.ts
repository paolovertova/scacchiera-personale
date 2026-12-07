import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import dati from '../../test/dati/partita-analizzata.json'
import { classificaPartita } from '../analisi/classifica'
import { mosseDaPgn } from '../analisi/partita'
import { generaPuzzle, soluzioneDaLinea } from './genera'
import { aggiornaSm2, GIORNO, nuovoSm2, qualitaPuzzle, descriviIntervallo } from './sm2'
import { alternativaValida, eMatto } from './verifica'
import { creaPuzzlePartita, puzzleDaRipassare, registraTentativo } from './archivio'
import type { Partita } from '../../db/db'

const partita = (id: string, colore: 'w' | 'b' | null): Partita => ({
  id, fonte: 'pgn', pgn: dati.pgn, data: 0, cadenza: 'rapid', valutata: true, colore, bianco: 'paoloxem', nero: 'lupo_di_mare',
  avversario: 'lupo_di_mare', risultato: 'patta', esito: '*', semimosse: 28, importata: 0, analizzata: 1,
} as Partita)

describe('SM-2', () => {
  it('intervalli 1, 6, poi moltiplicati per la facilità', () => {
    let s = nuovoSm2(0)
    s = aggiornaSm2(s, 5, 0)
    expect(s.intervallo).toBe(1)
    s = aggiornaSm2(s, 5, 0)
    expect(s.intervallo).toBe(6)
    s = aggiornaSm2(s, 5, 0)
    expect(s.intervallo).toBe(Math.round(6 * 2.7))
    expect(s.scadenza).toBe(s.intervallo * GIORNO)
  })
  it('un errore riporta il puzzle a domani e abbassa la facilità', () => {
    const s = aggiornaSm2({ facilita: 2.5, intervallo: 15, ripetizioni: 3, scadenza: 0 }, 1, 0)
    expect(s).toMatchObject({ intervallo: 1, ripetizioni: 0 })
    expect(s.facilita).toBeLessThan(2.5)
    expect(aggiornaSm2({ ...s, facilita: 1.3 }, 0, 0).facilita).toBe(1.3)
  })
  it('qualità dal modo di risolvere', () => {
    expect(qualitaPuzzle({ errori: 0, aiuti: 0, soluzioneVista: false })).toBe(5)
    expect(qualitaPuzzle({ errori: 0, aiuti: 1, soluzioneVista: false })).toBe(3)
    expect(qualitaPuzzle({ errori: 2, aiuti: 0, soluzioneVista: false })).toBe(2)
    expect(qualitaPuzzle({ errori: 0, aiuti: 0, soluzioneVista: true })).toBe(1)
    expect(descriviIntervallo(6)).toBe('tra 6 giorni')
  })
})

describe('soluzione dei puzzle', () => {
  it('matto in 2: tre semimosse', () => {
    // Matto dell'imbecille rovesciato: il Bianco matta in 2 con Dh5 non serve; uso un matto di torre
    const fen = '6k1/5ppp/8/8/8/8/5PPP/R2R2K1 w - - 0 1'
    expect(soluzioneDaLinea(fen, { mate: 1, linea: ['d1d8', 'g8h8'] })).toEqual(['d1d8'])
  })
  it('sequenza forzante: cattura, ripresa, cattura', () => {
    // Il Bianco prende in d5, il Nero riprende, il Bianco prende ancora
    const fen = '4k3/8/8/3q4/8/2N5/8/3RK3 w - - 0 1'
    expect(soluzioneDaLinea(fen, { mate: null, linea: ['c3d5', 'e8e7', 'd1d2'] })).toEqual(['c3d5'])
  })
  it('si ferma alla prima mossa tranquilla', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'
    expect(soluzioneDaLinea(fen, { mate: null, linea: ['e2e4', 'e8e7', 'e4e5'] })).toEqual(['e2e4'])
  })
})

describe('alternative', () => {
  it('accetta un altro matto se la soluzione era un matto', () => {
    expect(alternativaValida({ cp: null, mate: 2 }, { cp: null, mate: 3 }, 'w')).toBe(true)
    expect(alternativaValida({ cp: null, mate: 2 }, { cp: 900, mate: null }, 'w')).toBe(false)
    expect(alternativaValida({ cp: null, mate: -2 }, { cp: null, mate: -1 }, 'b')).toBe(true)
  })
  it('accetta una mossa che perde poco, rifiuta quella che butta il vantaggio', () => {
    expect(alternativaValida({ cp: 500, mate: null }, { cp: 470, mate: null }, 'w')).toBe(true)
    expect(alternativaValida({ cp: 500, mate: null }, { cp: 50, mate: null }, 'w')).toBe(false)
    expect(alternativaValida({ cp: -500, mate: null }, { cp: -480, mate: null }, 'b')).toBe(true)
  })
  it('riconosce il matto', () => {
    expect(eMatto('3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1')).toBe(true)
  })
})

describe('generazione dalla partita analizzata', () => {
  const { mosse } = mosseDaPgn(dati.pgn)
  const classificate = classificaPartita(mosse, dati.posizioni as never)

  it('8.Ac4?? diventa un puzzle con soluzione dxc6', () => {
    const p = generaPuzzle('x', 'w', mosse, dati.posizioni as never, classificate, {}, 1000)
    const ac4 = p.find((q) => q.semimossa === 14)
    expect(ac4).toBeDefined()
    expect(ac4!.soluzione[0]).toBe('d5c6')
    expect(ac4!.soluzione.length % 2).toBe(1)
    expect(ac4!.mossaGiocata!.slice(2, 4)).toBe('c4')
    expect(p.every((q) => mosse[q.semimossa].colore === 'w')).toBe(true)
  })

  beforeEach(async () => {
    await db.puzzle.clear()
    await db.partite.clear()
    await db.analisi.clear()
  })

  it('salva i puzzle una volta sola e programma il ripasso', async () => {
    await db.partite.add(partita('p1', 'w'))
    await db.analisi.add({ partitaId: 'p1', profondita: 15, posizioni: dati.posizioni as never, precisione: { w: 0, b: 0 }, conteggi: { w: {}, b: {} }, creata: 0 })
    const n = await creaPuzzlePartita('p1')
    expect(n).toBeGreaterThan(0)
    expect(await creaPuzzlePartita('p1')).toBe(0)
    expect((await db.analisi.get('p1'))?.puzzleGenerati).toBe(true)
    const oggi = await puzzleDaRipassare(10)
    expect(oggi.length).toBe(n)
    const giorni = await registraTentativo(oggi[0].id, { errori: 0, aiuti: 0, soluzioneVista: false })
    expect(giorni).toBe(1)
    expect((await puzzleDaRipassare(10)).length).toBe(n - 1)
  })

  it('senza colore non crea puzzle', async () => {
    await db.partite.add(partita('p2', null))
    await db.analisi.add({ partitaId: 'p2', profondita: 15, posizioni: dati.posizioni as never, precisione: { w: 0, b: 0 }, conteggi: { w: {}, b: {} }, creata: 0 })
    expect(await creaPuzzlePartita('p2')).toBe(0)
  })
})
