import { describe, expect, it } from 'vitest'
import { interpretaConfig } from './firebase'

describe('configurazione Firebase', () => {
  it('accetta il codice copiato dalla console', () => {
    const c = interpretaConfig(`const firebaseConfig = {
  apiKey: "AIza-prova",
  authDomain: 'prova.firebaseapp.com', // commento
  projectId: "prova",
  storageBucket: "prova.firebasestorage.app",
  appId: "1:2:web:3",
};`)
    expect(c?.projectId).toBe('prova')
    expect(c?.authDomain).toBe('prova.firebaseapp.com')
  })
  it('accetta il JSON e rifiuta testo incompleto', () => {
    expect(interpretaConfig('{"apiKey":"a","authDomain":"b","projectId":"c","appId":"d"}')?.apiKey).toBe('a')
    expect(interpretaConfig('{"apiKey":"a"}')).toBeNull()
    expect(interpretaConfig('niente')).toBeNull()
  })
})
