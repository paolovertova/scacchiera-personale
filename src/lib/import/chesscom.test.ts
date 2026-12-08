import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../db/db'
import { partitaApi } from '../../test/dati/esempi'
import { archiviDaScaricare, leggiStatoSync, partitaDaChessCom, sincronizzaChessCom } from './chesscom'
import { importaPgn } from './importaPgn'
import { ErroreImport } from './pgn'

const A = (m: string) => `https://api.chess.com/pub/player/paoloxem/games/${m}`

describe('partitaDaChessCom', () => {
  it('usa i dati dell’API', () => {
    const p = partitaDaChessCom(partitaApi({ rated: false, time_class: 'blitz' }), 'paoloxem')!
    expect(p).toMatchObject({ id: 'https://www.chess.com/game/live/987654321', colore: 'w', valutata: false, cadenza: 'blitz', data: 1709662502000, risultato: 'persa' })
  })
  it('salta Chess960 e partite senza PGN', () => {
    expect(partitaDaChessCom(partitaApi({ rules: 'chess960' }), 'paoloxem')).toBeNull()
    expect(partitaDaChessCom(partitaApi({ pgn: undefined }), 'paoloxem')).toBeNull()
  })
})

describe('archiviDaScaricare', () => {
  const archivi = [A('2024/01'), A('2023/11'), A('2024/03'), A('2024/02')]
  const ora = new Date(Date.UTC(2024, 2, 20))
  it('prima volta: ultimi N mesi, in ordine', () => {
    expect(archiviDaScaricare(archivi, undefined, 2, ora)).toEqual([A('2024/02'), A('2024/03')])
    expect(archiviDaScaricare(archivi, undefined, null, ora)).toHaveLength(4)
  })
  it("le volte successive: dall'ultimo mese scaricato", () => {
    expect(archiviDaScaricare(archivi, '2024/02', 3, ora)).toEqual([A('2024/02'), A('2024/03')])
  })
})

function finto(risposte: Record<string, unknown>) {
  return vi.fn(async (url: string) => {
    if (!(url in risposte)) return new Response('', { status: 404 })
    const r = risposte[url]
    return typeof r === 'number' ? new Response('', { status: r }) : new Response(JSON.stringify(r), { status: 200 })
  }) as unknown as typeof fetch
}

describe('sincronizzaChessCom', () => {
  const MARZO = new Date('2024-03-15T12:00:00Z')
  beforeEach(async () => {
    await db.partite.clear()
    await db.meta.clear()
  })

  it('scarica, salva senza doppioni e poi riparte dall’ultimo mese', async () => {
    const g2 = partitaApi({ url: 'https://www.chess.com/game/live/2', end_time: 1709000000 })
    const fetcher = finto({
      'https://api.chess.com/pub/player/paoloxem/games/archives': { archives: [A('2024/02'), A('2024/03')] },
      [A('2024/02')]: { games: [g2, partitaApi({ url: 'x', rules: 'bughouse' })] },
      [A('2024/03')]: { games: [partitaApi()] },
    })
    const progressi: number[] = []
    const r = await sincronizzaChessCom({ username: 'PaoloXem', mesi: null, fetcher, ora: MARZO, onProgresso: (p) => progressi.push(p.fatti) })
    expect(r).toEqual({ nuove: 2, archivi: 2, saltate: 1 })
    expect(progressi).toEqual([0, 1, 2])
    expect(await db.partite.count()).toBe(2)
    expect((await leggiStatoSync('paoloxem'))?.ultimoArchivio).toBe('2024/03')

    // seconda volta: rilegge solo marzo, nessuna partita nuova
    const r2 = await sincronizzaChessCom({ username: 'paoloxem', fetcher, ora: MARZO })
    expect(r2.nuove).toBe(0)
    expect(r2.archivi).toBe(1)
  })

  it('non sovrascrive una partita già analizzata', async () => {
    const fetcher = finto({
      'https://api.chess.com/pub/player/paoloxem/games/archives': { archives: [A('2024/03')] },
      [A('2024/03')]: { games: [partitaApi()] },
    })
    await sincronizzaChessCom({ username: 'paoloxem', mesi: null, fetcher })
    await db.partite.update('https://www.chess.com/game/live/987654321', { analizzata: 1 })
    await db.meta.clear()
    await sincronizzaChessCom({ username: 'paoloxem', mesi: null, fetcher })
    expect((await db.partite.get('https://www.chess.com/game/live/987654321'))?.analizzata).toBe(1)
  })

  it('chiede anche il mese in corso se manca dall’elenco', async () => {
    const fetcher = finto({
      'https://api.chess.com/pub/player/paoloxem/games/archives': { archives: [A('2024/02')] },
      [A('2024/02')]: { games: [] },
      [A('2024/03')]: { games: [partitaApi()] },
    })
    const r = await sincronizzaChessCom({ username: 'paoloxem', mesi: null, fetcher, ora: MARZO })
    expect(r.nuove).toBe(1)
    expect((await leggiStatoSync('paoloxem'))?.ultimoArchivio).toBe('2024/03')
    // se il mese in corso non esiste ancora (404) non è un errore
    await db.meta.clear()
    const vuoto = finto({ 'https://api.chess.com/pub/player/paoloxem/games/archives': { archives: [A('2024/02')] }, [A('2024/02')]: { games: [] } })
    expect((await sincronizzaChessCom({ username: 'paoloxem', mesi: null, fetcher: vuoto, ora: MARZO })).nuove).toBe(0)
    expect((await leggiStatoSync('paoloxem'))?.ultimoArchivio).toBe('2024/02')
  })

  it('errori comprensibili', async () => {
    await expect(sincronizzaChessCom({ username: 'nessuno', fetcher: finto({}) })).rejects.toThrow('Utente non trovato')
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch
    await expect(sincronizzaChessCom({ username: 'paoloxem', fetcher: offline })).rejects.toThrow(ErroreImport)
    await expect(sincronizzaChessCom({ username: '  ' })).rejects.toThrow('username')
  })
})

describe('importaPgn', () => {
  beforeEach(() => db.partite.clear())
  it('conta nuove, doppie ed errori', async () => {
    const testo = `${partitaApi().pgn}\n\n1. e4 e5 2. Ke3 Kxe3 *\n1. d4 d5 *`
    const r = await importaPgn(testo, 'paoloxem')
    expect(r).toMatchObject({ trovate: 3, nuove: 2, doppie: 0, senzaColore: 1 })
    expect(r.errori).toHaveLength(1)
    const r2 = await importaPgn(testo, 'paoloxem')
    expect(r2).toMatchObject({ nuove: 0, doppie: 2 })
  })
})
