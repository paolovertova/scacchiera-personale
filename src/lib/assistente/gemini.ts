import type { Linea } from '../motore/uci'
import { descriviValutazione, lineaSan, minacce, NOME_COLORE } from './conoscenza'
import type { ContestoAssistente } from './contesto'

export const MODELLO_PREDEFINITO = 'gemini-flash-latest'
const BASE = 'https://generativelanguage.googleapis.com/v1beta'

export interface Messaggio {
  da: 'io' | 'alfio'
  testo: string
}

const ISTRUZIONI = `Sei Franci, un allenatore di scacchi simpatico e paziente dentro l'app "Scacchiera Personale".
Parli in italiano, dai del tu, con frasi semplici e brevi (al massimo 120 parole), senza elenchi lunghi né markdown pesante.
Usa la notazione italiana: R re, D donna, T torre, A alfiere, C cavallo (es. Cf3, Axc6, O-O).
Non calcolare le varianti da solo: per le mosse e le valutazioni fidati SOLO dell'analisi di Stockfish che ti viene data. Se non hai l'analisi, parla di idee generali e non inventare mosse.
Se l'allenamento è "segreto" (puzzle o esercizio), non dire la soluzione a meno che te la chiedano esplicitamente: dai indizi.
Spiega il perché delle cose (idee, piani, temi tattici) a un giocatore di livello club che vuole migliorare.`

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

export class ErroreGemini extends Error {}

/** Una domanda libera a Gemini, con il contesto della schermata e gli ultimi messaggi. */
export async function chiediGemini(opz: {
  chiave: string
  modello?: string
  domanda: string
  contesto: ContestoAssistente | null
  linee: Linea[] | null
  storia: Messaggio[]
  segnale?: AbortSignal
}): Promise<string> {
  const contents = [
    ...opz.storia.slice(-8).map((m) => ({ role: m.da === 'io' ? 'user' : 'model', parts: [{ text: m.testo }] })),
    { role: 'user', parts: [{ text: `[Cosa vedo sullo schermo]\n${descriviContesto(opz.contesto, opz.linee)}\n\n[La mia domanda]\n${opz.domanda}` }] },
  ]
  let r: Response
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(opz.modello || MODELLO_PREDEFINITO)}:generateContent`, {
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
    if (r.status === 400 && /API_KEY|API key/i.test(corpo)) throw new ErroreGemini('La chiave di Gemini non è valida: controllala in Impostazioni.')
    if (r.status === 403) throw new ErroreGemini('La chiave di Gemini non ha accesso a questo modello.')
    if (r.status === 404) throw new ErroreGemini('Il modello di Gemini indicato in Impostazioni non esiste più: prova «gemini-flash-latest».')
    if (r.status === 429) throw new ErroreGemini('Hai finito le domande gratuite di Gemini per ora: riprova più tardi. Intanto uso le mie regole.')
    throw new ErroreGemini(`Gemini ha risposto con un errore (${r.status}).`)
  }
  const dati = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }
  const testo = dati.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
  if (!testo) throw new ErroreGemini('Gemini non ha risposto: prova a riformulare la domanda.')
  return testo
}

/** Controlla che la chiave funzioni. */
export async function provaChiave(chiave: string, modello = MODELLO_PREDEFINITO): Promise<string | null> {
  try {
    await chiediGemini({ chiave, modello, domanda: 'Rispondi solo: ok', contesto: null, linee: null, storia: [] })
    return null
  } catch (e) {
    return e instanceof Error ? e.message : 'Errore sconosciuto.'
  }
}
