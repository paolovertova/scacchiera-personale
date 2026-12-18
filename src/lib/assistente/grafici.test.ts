import { describe, expect, it } from 'vitest'
import type { Statistiche } from '../statistiche/calcola'
import { calcolaGrafico, estraiGrafici, graficiDaDomanda } from './grafici'

const s = {
  partite: 3,
  analizzate: 2,
  risultati: { vinte: 2, patte: 0, perse: 1 },
  perColore: { w: { partite: 2, punteggio: 100 }, b: { partite: 1, punteggio: 0 } },
  precisioneMedia: 80,
  andamentoPrecisione: [
    { data: 1, precisione: 75, id: 'a' },
    { data: 2, precisione: 85, id: 'b' },
  ],
  elo: { blitz: [{ data: 1, elo: 600 }, { data: 2, elo: 640 }] },
  aperture: [{ nome: 'Partita Italiana', colore: 'w', partite: 2, punteggio: 100 }],
  perFase: { apertura: { precisione: 90, erroriPerPartita: 0.5, partite: 2 }, mediogioco: { precisione: null, erroriPerPartita: 0, partite: 0 }, finale: { precisione: 70, erroriPerPartita: 1, partite: 1 } },
  tempoRimasto: [],
  velocita: [],
  conOrologio: 0,
  ricorrenti: [{ tema: 'forchetta', volte: 3, partite: 2 }],
  motiviSconfitta: [],
} as unknown as Statistiche

describe('grafici di Franci', () => {
  it('calcola i grafici dalle statistiche vere', () => {
    const elo = calcolaGrafico(s, 'elo')
    expect(elo?.tipo === 'linea' && elo.punti.map((p) => p.y)).toEqual([600, 640])
    expect(calcolaGrafico(s, 'elo:rapid')).toBeNull()
    const fasi = calcolaGrafico(s, 'fasi')
    expect(fasi?.tipo === 'barre' && fasi.barre.map((b) => b.chiave)).toEqual(['apertura', 'finale'])
    expect(calcolaGrafico(s, 'tempo')).toBeNull()
    expect(calcolaGrafico(s, 'boh')).toBeNull()
  })
  it('capisce quale grafico chiede la domanda', () => {
    expect(graficiDaDomanda('fammi vedere il mio rating blitz')).toEqual(['elo:blitz'])
    expect(graficiDaDomanda('come va la precisione nel finale?')).toEqual(['fasi'])
    expect(graficiDaDomanda('aperture col nero')).toEqual(['aperture-nero'])
  })
  it('toglie i segnaposto dalla risposta', () => {
    expect(estraiGrafici('Stai salendo!\n[grafico:elo:blitz]')).toEqual({ testo: 'Stai salendo!', grafici: ['elo:blitz'] })
  })
})
