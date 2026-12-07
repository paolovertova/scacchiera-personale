import { beforeEach, describe, expect, it } from 'vitest'
import { limita, PREDEFINITE, useImpostazioni } from './impostazioni'

describe('impostazioni', () => {
  beforeEach(() => useImpostazioni.getState().ripristina())

  it('parte dai valori predefiniti', () => {
    const s = useImpostazioni.getState()
    expect(s.usernameChessCom).toBe('paoloxem')
    expect(s.profondita).toBe(15)
    expect(s.tema).toBe('scuro')
  })
  it('salva le modifiche nel localStorage', () => {
    useImpostazioni.getState().imposta('scacchiera', 'torneo')
    expect(useImpostazioni.getState().scacchiera).toBe('torneo')
    const salvato = JSON.parse(localStorage.getItem('scacchiera-impostazioni') ?? '{}')
    expect(salvato.state.scacchiera).toBe('torneo')
  })
  it('ripristina tutto', () => {
    useImpostazioni.getState().imposta('pezzi', 'merida')
    useImpostazioni.getState().ripristina()
    expect(useImpostazioni.getState().pezzi).toBe(PREDEFINITE.pezzi)
  })
  it('limita i valori numerici', () => {
    expect(limita(25, 12, 20)).toBe(20)
    expect(limita(3, 5, 30)).toBe(5)
    expect(limita(14.6, 12, 20)).toBe(15)
  })
})
