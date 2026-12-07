import { afterEach, describe, expect, it, vi } from 'vitest'
import { chiediGemini, modelloValido, provaChiave } from './gemini'

const ok = (testo: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: testo }] } }] }), { status: 200 })
const errore = (stato: number, corpo = '{}') => new Response(corpo, { status: stato })

/** Finto fetch che risponde in ordine e ricorda quale modello è stato chiamato. */
function finto(...risposte: Response[]) {
  const chiamati: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      chiamati.push(decodeURIComponent(url.split('/models/')[1].split(':')[0]))
      return risposte.shift() ?? errore(503)
    }),
  )
  return chiamati
}

const domanda = { chiave: 'k', domanda: 'ciao', contesto: null, linee: null, storia: [], pausaMs: 0 }

afterEach(() => vi.unstubAllGlobals())

describe('chiediGemini', () => {
  it('se Google è sovraccarico riprova e poi risponde', async () => {
    const chiamati = finto(errore(503), ok('eccomi'))
    expect(await chiediGemini(domanda)).toBe('eccomi')
    expect(chiamati).toEqual(['gemini-flash-latest', 'gemini-flash-latest'])
  })

  it('se il modello resta sovraccarico passa al modello leggero', async () => {
    const chiamati = finto(errore(503), errore(503), ok('dal leggero'))
    expect(await chiediGemini(domanda)).toBe('dal leggero')
    expect(chiamati[2]).toBe('gemini-flash-lite-latest')
  })

  it('con la quota finita prova subito il modello leggero', async () => {
    const chiamati = finto(errore(429), ok('ok'))
    expect(await chiediGemini(domanda)).toBe('ok')
    expect(chiamati).toEqual(['gemini-flash-latest', 'gemini-flash-lite-latest'])
  })

  it('una chiave sbagliata non viene ritentata', async () => {
    const chiamati = finto(errore(400, '{"error":{"message":"API key not valid"}}'))
    await expect(chiediGemini(domanda)).rejects.toThrow('non è valida')
    expect(chiamati).toHaveLength(1)
  })

  it('se tutti sono sovraccarichi lo dice in italiano', async () => {
    finto()
    await expect(chiediGemini(domanda)).rejects.toThrow('sovraccarico')
  })
})

describe('provaChiave', () => {
  it('salva la chiave anche se Google è sovraccarico', async () => {
    finto()
    const esito = await provaChiave('k', undefined, 0)
    expect(esito.valida).toBe(true)
    expect(esito.messaggio).toMatch('sovraccarico')
  })

  it('rifiuta una chiave non valida', async () => {
    finto(errore(400, 'API_KEY_INVALID'))
    expect((await provaChiave('k', undefined, 0)).valida).toBe(false)
  })

  it('dice che funziona quando risponde', async () => {
    finto(ok('ok'))
    expect(await provaChiave('k', undefined, 0)).toEqual({ valida: true, messaggio: expect.stringMatching('Funziona') })
  })
})

describe('modelloValido', () => {
  it('accetta solo nomi di modelli Gemini', () => {
    expect(modelloValido('gemini-2.5-flash')).toBe('gemini-2.5-flash')
    expect(modelloValido('nome@esempio.com')).toBe('gemini-flash-latest')
    expect(modelloValido('')).toBe('gemini-flash-latest')
  })

  it("un'email nel campo del modello non finisce mai nell'indirizzo", async () => {
    const chiamati = finto(ok('ok'))
    await chiediGemini({ ...domanda, modello: 'nome@esempio.com' })
    expect(chiamati).toEqual(['gemini-flash-latest'])
  })
})
