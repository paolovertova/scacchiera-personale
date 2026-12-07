import type { FirebaseApp } from 'firebase/app'
import type { Auth, User } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
import type { TabellaSincronizzata } from '../../db/db'
import type { DocRemoto, Remoto } from './sincronizza'
import { PROGETTO_FIREBASE } from './progetto'

/** I dati del progetto Firebase (Console → Impostazioni progetto → La tua app web). */
export interface ConfigFirebase {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
  [k: string]: string
}

const CHIAVE_CONFIG = 'scacchiera-firebase'

/** La configurazione: prima quella incollata in Impostazioni, poi quella messa al momento della build. */
export function leggiConfig(): ConfigFirebase | null {
  try {
    const locale = localStorage.getItem(CHIAVE_CONFIG)
    if (locale) return JSON.parse(locale) as ConfigFirebase
  } catch {
    /* configurazione rovinata: la ignoro */
  }
  const env = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined
  if (env) {
    try {
      return JSON.parse(env) as ConfigFirebase
    } catch {
      /* variabile rovinata: uso il progetto dell'app */
    }
  }
  // nei test niente progetto predefinito
  return import.meta.env.MODE === 'test' ? null : PROGETTO_FIREBASE
}

/**
 * Accetta sia il JSON puro sia il pezzo di codice che Firebase mostra
 * (`const firebaseConfig = { apiKey: "...", ... };`).
 */
export function interpretaConfig(testo: string): ConfigFirebase | null {
  // Il codice copiato da Firebase contiene anche "import { initializeApp }": parto dalla graffa dopo "firebaseConfig"
  const nome = testo.indexOf('firebaseConfig')
  const inizio = testo.indexOf('{', nome >= 0 ? nome : 0)
  if (inizio < 0) return null
  let livello = 0
  let fine = -1
  for (let i = inizio; i < testo.length; i++) {
    if (testo[i] === '{') livello++
    else if (testo[i] === '}' && --livello === 0) {
      fine = i
      break
    }
  }
  if (fine < 0) return null
  const corpo = testo.slice(inizio, fine + 1)
  let oggetto: Record<string, unknown>
  try {
    oggetto = JSON.parse(corpo)
  } catch {
    // stile JavaScript: chiavi senza virgolette, apici singoli, virgola finale
    const json = corpo
      .replace(/\/\/[^\n]*/g, '')
      .replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":')
      .replace(/'([^']*)'/g, '"$1"')
      .replace(/,\s*}/g, '}')
    try {
      oggetto = JSON.parse(json)
    } catch {
      return null
    }
  }
  const c = oggetto as ConfigFirebase
  return c.apiKey && c.projectId && c.authDomain && c.appId ? c : null
}

export function salvaConfig(c: ConfigFirebase | null) {
  if (c) localStorage.setItem(CHIAVE_CONFIG, JSON.stringify(c))
  else localStorage.removeItem(CHIAVE_CONFIG)
}

interface Servizi {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let servizi: Promise<Servizi> | null = null

/** Firebase si carica solo quando serve (è pesante). */
export function avviaFirebase(): Promise<Servizi> | null {
  const config = leggiConfig()
  if (!config) return null
  servizi ??= (async () => {
    const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')])
    const app = initializeApp(config)
    const a = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] })
    return { app, auth: a, db: fs.getFirestore(app) }
  })()
  return servizi
}

const MESSAGGI: Record<string, string> = {
  'auth/invalid-credential': 'Email o password sbagliate.',
  'auth/wrong-password': 'Password sbagliata.',
  'auth/user-not-found': 'Nessun account con questa email.',
  'auth/email-already-in-use': 'Esiste già un account con questa email: usa «Accedi».',
  'auth/weak-password': 'La password deve avere almeno 6 caratteri.',
  'auth/invalid-email': 'L’email non è valida.',
  'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto.',
  'auth/network-request-failed': 'Nessuna connessione a Internet.',
  'auth/operation-not-allowed': 'Nel progetto Firebase l’accesso con email e password non è attivo.',
  'auth/admin-restricted-operation': 'Nel progetto Firebase la creazione di nuovi account è disattivata.',
  'auth/invalid-api-key': 'La configurazione Firebase non è valida (apiKey).',
  'permission-denied': 'Firestore ha rifiutato l’accesso: controlla le regole di sicurezza.',
}

export function messaggioErrore(e: unknown): string {
  const codice = (e as { code?: string })?.code ?? ''
  if (codice.startsWith('auth/api-key-not-valid')) return MESSAGGI['auth/invalid-api-key']
  return MESSAGGI[codice] ?? (e instanceof Error ? e.message : String(e))
}

export async function accedi(email: string, password: string) {
  const s = await avviaFirebase()
  if (!s) throw new Error('Firebase non è configurato.')
  const { signInWithEmailAndPassword } = await import('firebase/auth')
  return (await signInWithEmailAndPassword(s.auth, email, password)).user
}

export async function creaAccount(email: string, password: string) {
  const s = await avviaFirebase()
  if (!s) throw new Error('Firebase non è configurato.')
  const { createUserWithEmailAndPassword } = await import('firebase/auth')
  return (await createUserWithEmailAndPassword(s.auth, email, password)).user
}

export async function reimpostaPassword(email: string) {
  const s = await avviaFirebase()
  if (!s) throw new Error('Firebase non è configurato.')
  const { sendPasswordResetEmail } = await import('firebase/auth')
  await sendPasswordResetEmail(s.auth, email)
}

export async function esci() {
  const s = await avviaFirebase()
  if (!s) return
  const { signOut } = await import('firebase/auth')
  await signOut(s.auth)
}

/** Avvisa quando l'utente entra o esce (anche al riavvio dell'app). */
export async function osservaUtente(cb: (u: User | null) => void): Promise<() => void> {
  const s = await avviaFirebase()
  if (!s) {
    cb(null)
    return () => {}
  }
  const { onAuthStateChanged } = await import('firebase/auth')
  return onAuthStateChanged(s.auth, cb)
}

/**
 * Firestore come «Remoto»: utenti/{uid}/{tabella}/{id}.
 * I dati viaggiano come testo JSON (Firestore non accetta liste annidate).
 */
export async function remotoFirestore(uid: string): Promise<Remoto> {
  const s = await avviaFirebase()
  if (!s) throw new Error('Firebase non è configurato.')
  const fs = await import('firebase/firestore')
  const colonna = (t: TabellaSincronizzata) => fs.collection(s.db, 'utenti', uid, t)
  return {
    async leggiDopo(tabella, da) {
      const q = fs.query(colonna(tabella), fs.where('scritto', '>', fs.Timestamp.fromMillis(da)))
      const snap = await fs.getDocs(q)
      return snap.docs.map((d) => {
        const x = d.data() as { id: string; aggiornato: number; eliminato?: boolean; json?: string; scritto?: { toMillis(): number } }
        return {
          id: x.id,
          aggiornato: x.aggiornato,
          eliminato: x.eliminato,
          dati: x.json ? (JSON.parse(x.json) as Record<string, unknown>) : undefined,
          scritto: x.scritto?.toMillis(),
        } satisfies DocRemoto
      })
    },
    async scrivi(tabella, docs) {
      for (let i = 0; i < docs.length; i += 400) {
        const batch = fs.writeBatch(s.db)
        for (const d of docs.slice(i, i + 400)) {
          batch.set(fs.doc(colonna(tabella), encodeURIComponent(d.id)), {
            id: d.id,
            aggiornato: d.aggiornato,
            eliminato: !!d.eliminato,
            json: d.dati ? JSON.stringify(d.dati) : null,
            scritto: fs.serverTimestamp(),
          })
        }
        await batch.commit()
      }
    },
  }
}
