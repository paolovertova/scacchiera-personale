import type { ConfigFirebase } from './firebase'

/**
 * Il progetto Firebase dell'app (configurazione web di Firebase: non è segreta,
 * i dati sono protetti dal login e dalle regole in firestore.rules).
 * Si può sostituire incollandone un'altra in Impostazioni → Cloud e sincronizzazione.
 */
export const PROGETTO_FIREBASE: ConfigFirebase = {
  apiKey: 'AIzaSyABtstGl6OavsF01WAhkIda1SUrHrvDacU',
  authDomain: 'scacchiera-7d7f0.firebaseapp.com',
  projectId: 'scacchiera-7d7f0',
  storageBucket: 'scacchiera-7d7f0.firebasestorage.app',
  messagingSenderId: '917855412960',
  appId: '1:917855412960:web:7ec16cfc776265f0ed2685',
}
