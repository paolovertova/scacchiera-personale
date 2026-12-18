import { create } from 'zustand'
import { useEffect } from 'react'
import { db } from '../db/db'
import { CON_GRAFICO, type ContestoAssistente, type IdDomanda } from '../lib/assistente/contesto'
import { estraiGrafici, graficiDaDomanda } from '../lib/assistente/grafici'
import { chiediGemini, ErroreGemini, modelloValido, type Messaggio } from '../lib/assistente/gemini'
import { rispostaRegole, type Valuta } from '../lib/assistente/rispondi'
import { Motore } from '../lib/motore/motore'
import type { Linea } from '../lib/motore/uci'
import { NOMI_TEMI, type Tema } from '../lib/spiegazioni/spiega'
import { profiloGiocatore } from '../lib/assistente/profilo'
import { calcolaStatistiche } from '../lib/statistiche/calcola'
import { calcolaResoconto, puntiFortiDeboli, testoResoconto } from '../lib/statistiche/resoconto'
import { useImpostazioni } from './impostazioni'
import { parla, stopVoce } from '../lib/assistente/voce'

interface StatoAssistente {
  aperto: boolean
  contesto: ContestoAssistente | null
  messaggi: Messaggio[]
  /** Frase detta di propria iniziativa, mostrata in un fumetto accanto al robot. */
  fumetto: string | null
  pensa: boolean
  apri: (v?: boolean) => void
  impostaContesto: (c: ContestoAssistente | null) => void
  /** L'allenatore dice qualcosa di sua iniziativa (se nelle impostazioni può parlare da solo). */
  dici: (testo: string) => void
  chiudiFumetto: () => void
  /** Una domanda pronta (id) o scritta liberamente (testo). */
  chiedi: (domanda: { id?: string; testo: string }) => Promise<void>
  svuota: () => void
}

// Un motore tutto suo: così non interrompe l'analisi o la partita contro Stockfish
let motore: Motore | null = null
const cache = new Map<string, Linea[]>()
const valuta: Valuta = async (fen) => {
  const giaFatto = cache.get(fen)
  if (giaFatto) return giaFatto
  motore ??= new Motore()
  const r = await motore.cerca(fen, { profondita: 16, multipv: 2, tempo: 4000 })
  const linee = r.valutazione.linee
  // dal punto di vista del Bianco (come restituisce il motore)
  if (cache.size > 50) cache.clear()
  cache.set(fen, linee)
  return linee
}

const temiDeboli = async () => {
  const conteggi = new Map<string, number>()
  for (const p of await db.puzzle.toArray()) for (const t of p.temi) conteggi.set(t, (conteggi.get(t) ?? 0) + 1)
  return [...conteggi.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([t, quanti]) => ({ nome: NOMI_TEMI[t as Tema] ?? t, quanti }))
}

// Il profilo del giocatore per Gemini: si ricalcola al massimo ogni 5 minuti
let profilo: { testo: string; quando: number } | null = null
const profiloAttuale = async () => {
  if (profilo && Date.now() - profilo.quando < 5 * 60_000) return profilo.testo
  const [partite, analisi, puzzle] = await Promise.all([db.partite.toArray(), db.analisi.toArray(), db.puzzle.toArray()])
  const stat = calcolaStatistiche(partite, new Map(analisi.map((a) => [a.partitaId, a])))
  const { nome, usernameChessCom } = useImpostazioni.getState()
  const { forti, deboli } = puntiFortiDeboli(stat, puzzle)
  const punti = [
    forti.length ? `Punti forti: ${forti.map((p) => p.testo).join(' ')}` : '',
    deboli.length ? `Punti deboli: ${deboli.map((p) => `${p.testo}${p.lezione ? ` (lezione consigliata nell'app: «${p.lezione.titolo}»)` : ''}`).join(' ')}` : '',
  ].filter(Boolean)
  profilo = { testo: [profiloGiocatore({ nome, utente: usernameChessCom, stat, partite, puzzle }), ...punti].join('\n'), quando: Date.now() }
  return profilo.testo
}

let timerFumetto: ReturnType<typeof setTimeout> | undefined

export const useAssistente = create<StatoAssistente>()((set, get) => ({
  aperto: false,
  contesto: null,
  messaggi: [],
  fumetto: null,
  pensa: false,
  apri: (v) => {
    const aperto = v ?? !get().aperto
    if (!aperto) stopVoce()
    set({ aperto, fumetto: null })
  },
  impostaContesto: (contesto) => set({ contesto }),
  chiudiFumetto: () => set({ fumetto: null }),
  svuota: () => set({ messaggi: [] }),
  dici: (testo) => {
    const imp = useImpostazioni.getState()
    if (!imp.allenatore || !imp.allenatoreParla) return
    const messaggi = [...get().messaggi, { da: 'alfio' as const, testo }].slice(-40)
    if (imp.allenatoreVoce) parla(testo)
    if (get().aperto) return set({ messaggi })
    set({ messaggi, fumetto: testo })
    clearTimeout(timerFumetto)
    timerFumetto = setTimeout(() => set({ fumetto: null }), Math.min(12000, 4000 + testo.length * 45))
  },
  chiedi: async ({ id, testo }) => {
    if (get().pensa) return
    const storia = get().messaggi
    set({ messaggi: [...storia, { da: 'io', testo }], pensa: true })
    const { chiaveGemini, modelloGemini } = useImpostazioni.getState()
    const contesto = get().contesto
    let risposta: string
    let grafici: string[] = []
    try {
      const conGrafico = id ? CON_GRAFICO[id as IdDomanda] : undefined
      if (conGrafico) {
        risposta = conGrafico.testo
        grafici = conGrafico.grafici
      } else if (id === 'allenare' || id === 'forti') {
        // dai dati delle tue partite: punti deboli (con la lezione giusta) e punti forti
        const [partite, analisi, puzzle] = await Promise.all([db.partite.toArray(), db.analisi.toArray(), db.puzzle.toArray()])
        const r = calcolaResoconto(partite, new Map(analisi.map((a) => [a.partitaId, a])), puzzle)
        risposta = testoResoconto(r, id === 'forti' ? 'forti' : 'lavoro')
      } else if (id) {
        // domande pronte: rispondono le regole (veloci, gratis, senza Internet)
        risposta = await rispostaRegole(id, contesto, valuta, temiDeboli, !!chiaveGemini)
      } else if (chiaveGemini) {
        const [linee, chiSono] = await Promise.all([
          contesto?.fen ? valuta(contesto.fen).catch(() => null) : null,
          profiloAttuale().catch(() => undefined),
        ])
        const r = estraiGrafici(await chiediGemini({ chiave: chiaveGemini, modello: modelloValido(modelloGemini), domanda: testo, contesto, linee, storia, profilo: chiSono }))
        risposta = r.testo
        // se chiedi un grafico e Gemini non l'ha messo, lo aggiunge l'app
        grafici = r.grafici.length ? r.grafici : /grafic|andament|fammi vedere|mostrami/i.test(testo) ? graficiDaDomanda(testo) : []
      } else if (graficiDaDomanda(testo).length) {
        risposta = 'Ecco:'
        grafici = graficiDaDomanda(testo)
      } else {
        risposta =
          'Per rispondere a domande scritte liberamente mi serve una chiave gratuita di Google Gemini (Impostazioni → Allenatore). Intanto puoi usare le domande pronte qui sotto.'
      }
    } catch (e) {
      risposta = e instanceof ErroreGemini ? e.message : 'Ops, qualcosa è andato storto. Riprova tra un attimo.'
    }
    set({ messaggi: [...get().messaggi, { da: 'alfio' as const, testo: risposta, ...(grafici.length ? { grafici } : {}) }].slice(-40), pensa: false })
    if (useImpostazioni.getState().allenatoreVoce && risposta) parla(risposta)
  },
}))

/** Una pagina dice all'allenatore cosa c'è sullo schermo; il contesto sparisce quando la pagina si chiude. */
export function useContestoAssistente(c: ContestoAssistente | null | undefined) {
  const chiave = JSON.stringify(c)
  useEffect(() => {
    if (c !== undefined) useAssistente.getState().impostaContesto(c)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiave])
  useEffect(() => () => useAssistente.getState().impostaContesto(null), [])
}
