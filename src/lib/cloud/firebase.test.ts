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
  it('accetta tutto il blocco con gli import, come lo mostra Firebase', () => {
    const c = interpretaConfig(`// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
const firebaseConfig = {
  apiKey: "AIza-prova",
  authDomain: "prova.firebaseapp.com",
  projectId: "prova",
  appId: "1:2:web:3"
};
const app = initializeApp(firebaseConfig);`)
    expect(c?.projectId).toBe('prova')
  })
  it('accetta il JSON e rifiuta testo incompleto', () => {
    expect(interpretaConfig('{"apiKey":"a","authDomain":"b","projectId":"c","appId":"d"}')?.apiKey).toBe('a')
    expect(interpretaConfig('{"apiKey":"a"}')).toBeNull()
    expect(interpretaConfig('niente')).toBeNull()
  })
})
