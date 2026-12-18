import type { Linea } from '../motore/uci'
import { descriviValutazione, lineaSan, minacce, NOME_COLORE } from './conoscenza'
import type { ContestoAssistente } from './contesto'
import { ELENCO_GRAFICI } from './grafici'

export const MODELLO_PREDEFINITO = 'gemini-flash-latest'
const BASE = 'https://generativelanguage.googleapis.com/v1beta'

/**
 * Il modello scelto, solo se ha la forma di un modello Gemini; altrimenti quello predefinito.
 * Evita di mandare a Google testo qualsiasi (per esempio un'email messa lì dal riempimento automatico).
 */
export function modelloValido(m: string | undefined | null): string {
  const pulito = (m ?? '').trim().toLowerCase()
  return /^gemini-[a-z0-9.-]{1,60}$/.test(pulito) ? pulito : MODELLO_PREDEFINITO
}

export interface Messaggio {
  da: 'io' | 'alfio'
  testo: string
  /** Grafici da mostrare sotto la risposta (vedi assistente/grafici.ts). */
  grafici?: string[]
}

const ISTRUZIONI = `Sei Franci, un allenatore di scacchi simpatico e paziente dentro l'app "Scacchiera Personale".
Parli in italiano, dai del tu, con frasi semplici e brevi (al massimo 120 parole), senza elenchi lunghi né markdown pesante.
Usa la notazione italiana: R re, D donna, T torre, A alfiere, C cavallo (es. Cf3, Axc6, O-O).
Non calcolare le varianti da solo: per le mosse e le valutazioni fidati SOLO dell'analisi di Stockfish che ti viene data. Se non hai l'analisi, parla di idee generali e non inventare mosse.
Se l'allenamento è "segreto" (puzzle o esercizio), non dire la soluzione a meno che te la chiedano esplicitamente: dai indizi.
Conosci i dati del giocatore (rating, risultati, aperture, errori ricorrenti, ultime partite) dalla sezione "Chi sono": quando ti chiede di sé (rating, punti forti, punti deboli, su cosa lavorare) usali con i numeri esatti, indica la lezione dell'app consigliata, e collega i consigli ai suoi punti deboli. Non dire che un dato non è importante: se un dato manca, dì che non c'è nell'app.
Spiega il perché delle cose (idee, piani, temi tattici) a un giocatore di livello club che vuole migliorare.
L'app non ha più la pagina delle statistiche: i dati e i grafici li chiede a te. Quando ti chiede numeri, andamenti o grafici, rispondi coi numeri e aggiungi uno o più di questi segnaposto, ognuno su una riga da solo: l'app li sostituisce con il grafico fatto dalle partite vere. Usa solo questi:
${ELENCO_GRAFICI}`

/** Il contesto della schermata in testo, per il modello. */
export function descriviContesto(c: ContestoAssistente | null, linee: Linea[] | null): string {
  if (!c) return 'L’utente è in una pagina senza scacchiera.'
  const righe = [`Pagina: ${c.pagina}.`]
  if (c.mioColore) righe.push(`L'utente gioca col ${c.mioColore === 'w' ? 'Bianco' : 'Nero'}.`)
  if (c.fen) {
    righe.push(`Posizione (FEN): ${c.fen}. Tocca al ${NOME_COLORE[c.fen.split(' ')[1] as 'w' | 'b'].replace('il ', '')}.`)
    if (c.mosse) righe.push(`Mosse giocate: ${c.mosse}`)
    const m = minacce(c.fen)
    if (m.length) righe.push(`Osservazioni: ${m.join(' ')}`)
  }
  if (c.segreto) righe.push('Allenamento in corso: è "segreto", non svelare la soluzione se non richiesta.')
  if (linee?.length && c.fen) {
    righe.push('Analisi di Stockfish (linee migliori):')
    linee.forEach((l, i) => righe.push(`${i + 1}. ${lineaSan(c.fen!, l.pv, 8).join(' ')} — ${descriviValutazione(l, c.mioColore)}`))
  }
  for (const f of c.fatti ?? []) righe.push(`${f.domanda ? `${f.domanda} ` : ''}${f.testo}`)
  return righe.join('\n')
}

export class ErroreGemini extends Error {
  /** Codice HTTP della risposta, se Gemini ha risposto. */
  readonly stato?: number
  constructor(messaggio: string, stato?: number) {
    super(messaggio)
    this.stato = stato
  }
}

/** Se il modello scelto è sovraccarico o ha finito la quota, si prova il modello leggero. */
export const MODELLI_RISERVA = ['gemini-flash-latest', 'gemini-flash-lite-latest']
/** Errori passeggeri di Google (sovraccarico): vale la pena riprovare. */
const PASSEGGERO = new Set([500, 502, 503, 504])
const attendi = (ms: number, segnale?: AbortSignal) =>
  new Promise<void>((ok) => {
    const t = setTimeout(ok, ms)
    segnale?.addEventListener('abort', () => (clearTimeout(t), ok()), { once: true })
  })

interface OpzioniDomanda {
  chiave: string
  modello?: string
  domanda: string
  contesto: ContestoAssistente | null
  linee: Linea[] | null
  storia: Messaggio[]
  /** Chi è il giocatore: rating, risultati, aperture, punti deboli (vedi profilo.ts). */
  profilo?: string
  segnale?: AbortSignal
  /** Solo per i test: quanto aspettare prima di riprovare. */
  pausaMs?: number
}

/**
 * Una domanda libera a Gemini, con il contesto della schermata e gli ultimi messaggi.
 * Se Google è sovraccarico (503) riprova, poi passa al modello leggero.
 */
export async function chiediGemini(opz: OpzioniDomanda): Promise<string> {
  const modelli = [...new Set([modelloValido(opz.modello), ...MODELLI_RISERVA])]
  let ultimo: ErroreGemini | null = null
  for (const modello of modelli) {
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      try {
        return await chiediUnaVolta(opz, modello)
      } catch (e) {
        if (!(e instanceof ErroreGemini) || opz.segnale?.aborted) throw e
        // chiave sbagliata o senza connessione: inutile insistere
        if (e.stato === undefined || e.stato === 400 || e.stato === 403) throw e
        if (!ultimo || ultimo.stato === 404) ultimo = e
        if (!PASSEGGERO.has(e.stato)) break // quota finita o modello inesistente: si passa al prossimo
        if (tentativo === 0) await attendi(opz.pausaMs ?? 1500, opz.segnale)
      }
    }
  }
  throw ultimo ?? new ErroreGemini('Gemini non risponde: riprova più tardi.')
}

async function chiediUnaVolta(opz: OpzioniDomanda, modello: string): Promise<string> {
  const contents = [
    ...opz.storia.slice(-8).map((m) => ({ role: m.da === 'io' ? 'user' : 'model', parts: [{ text: m.testo }] })),
    { role: 'user', parts: [{ text: `${opz.profilo ? `[Chi sono: i miei dati nell'app]\n${opz.profilo}\n\n` : ''}[Cosa vedo sullo schermo]\n${descriviContesto(opz.contesto, opz.linee)}\n\n[La mia domanda]\n${opz.domanda}` }] },
  ]
  let r: Response
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(modello)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': opz.chiave },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: ISTRUZIONI }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 2048 } }),
      signal: opz.segnale,
    })
  } catch {
    throw new ErroreGemini('Non riesco a raggiungere Gemini: controlla la connessione.')
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '')
    if (r.status === 400 && /API_KEY|API key/i.test(corpo)) throw new ErroreGemini('La chiave di Gemini non è valida: controllala in Impostazioni.', 400)
    if (r.status === 403) throw new ErroreGemini('La chiave di Gemini non ha accesso a questo modello.', 403)
    if (r.status === 404) throw new ErroreGemini('Il modello di Gemini non è disponibile: riprova più tardi.', 404)
    if (r.status === 429) throw new ErroreGemini('Hai finito le domande gratuite di Gemini per ora: riprova più tardi. Intanto uso le mie regole.', 429)
    if (r.status === 400) throw new ErroreGemini(`Gemini non ha capito la richiesta (400).`, 400)
    if (PASSEGGERO.has(r.status)) throw new ErroreGemini('Gemini è sovraccarico in questo momento: riprova tra qualche minuto. Intanto uso le mie regole.', r.status)
    throw new ErroreGemini(`Gemini ha risposto con un errore (${r.status}).`, r.status)
  }
  const dati = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }
  const testo = dati.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
  if (!testo) throw new ErroreGemini('Gemini non ha risposto: prova a riformulare la domanda.')
  return testo
}

export interface EsitoProva {
  /** La chiave si può salvare. */
  valida: boolean
  messaggio: string
}

/**
 * Controlla che la chiave funzioni. Se Google è solo sovraccarico o la quota è finita,
 * la chiave è stata accettata: si salva lo stesso.
 */
export async function provaChiave(chiave: string, modello = MODELLO_PREDEFINITO, pausaMs?: number): Promise<EsitoProva> {
  try {
    await chiediGemini({ chiave, modello, domanda: 'Rispondi solo: ok', contesto: null, linee: null, storia: [], pausaMs })
    return { valida: true, messaggio: 'Funziona! Ora puoi scrivere a Franci qualsiasi domanda.' }
  } catch (e) {
    if (e instanceof ErroreGemini && e.stato !== undefined && (PASSEGGERO.has(e.stato) || e.stato === 429))
      return {
        valida: true,
        messaggio: 'Chiave salvata. Google in questo momento è sovraccarico: se Franci non risponde alle domande scritte, riprova tra qualche minuto.',
      }
    return { valida: false, messaggio: e instanceof Error ? e.message : 'Errore sconosciuto.' }
  }
}
