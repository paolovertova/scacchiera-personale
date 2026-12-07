import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import type { Linea } from '../motore/uci'
import { sanItaliano } from '../chess/notazione'
import { avversario, bilancio, caseAttaccate, elenco, giocaUci, materiale, nomePezzo, VALORE } from '../spiegazioni/geometria'
import { trovaForchetta, trovaLinea } from '../spiegazioni/temi'

// La "conoscenza" dell'allenatore senza intelligenza artificiale: regole sugli scacchi
// più la valutazione di Stockfish, trasformate in frasi in italiano.

export const NOME_COLORE: Record<Color, string> = { w: 'il Bianco', b: 'il Nero' }
const Maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** La stessa posizione, ma con l'altro giocatore al tratto (per vedere cosa minaccerebbe). */
function passaIlTurno(fen: string): Chess | null {
  const parti = fen.split(' ')
  parti[1] = parti[1] === 'w' ? 'b' : 'w'
  parti[3] = '-' // l'en passant non vale più
  try {
    const c = new Chess(parti.join(' '))
    return c
  } catch {
    return null // es. chi muove è sotto scacco: l'altro non può "passare"
  }
}

function matta(fen: string, san: string): boolean {
  const c = new Chess(fen)
  try {
    c.move(san)
  } catch {
    return false
  }
  return c.isCheckmate()
}

function caseAttaccateDa(chess: Chess, da: string): Square[] {
  return caseAttaccate(chess, da)
}

/** Pezzi di `colore` attaccati e non difesi, oppure attaccati da un pezzo che vale meno. */
export function pezziInPericolo(chess: Chess, colore: Color): { casa: Square; tipo: PieceSymbol; da: PieceSymbol }[] {
  const nemico = avversario(colore)
  const risultato: { casa: Square; tipo: PieceSymbol; da: PieceSymbol }[] = []
  for (const riga of chess.board())
    for (const p of riga) {
      if (!p || p.color !== colore || p.type === 'k') continue
      const attaccanti = chess.attackers(p.square, nemico)
      if (!attaccanti.length) continue
      const minimo = attaccanti.map((s) => chess.get(s)!.type).sort((a, b) => VALORE[a] - VALORE[b])[0]
      const difeso = chess.attackers(p.square, colore).length > 0
      if (!difeso || VALORE[minimo] < VALORE[p.type]) risultato.push({ casa: p.square, tipo: p.type, da: minimo })
    }
  return risultato.sort((a, b) => VALORE[b.tipo] - VALORE[a.tipo])
}

/** Cosa minaccia chi NON è al tratto, se potesse muovere di nuovo. Frasi in ordine di gravità. */
export function minacce(fen: string): string[] {
  const chess = new Chess(fen)
  const io = chess.turn()
  const lui = avversario(io)
  const frasi: string[] = []
  if (chess.isCheck()) frasi.push(`Sei sotto scacco: prima di tutto devi mettere al sicuro il re.`)
  const altro = passaIlTurno(fen)
  if (altro) {
    const mosse = altro.moves({ verbose: true })
    const matti = mosse.filter((m) => {
      const c = new Chess(altro.fen())
      c.move(m.san)
      return c.isCheckmate()
    })
    if (matti.length) frasi.push(`Attento: ${NOME_COLORE[lui]} minaccia matto con ${sanItaliano(matti[0].san)}.`)
    for (const m of mosse) {
      const c = new Chess(altro.fen())
      c.move(m.san)
      const forchetta = trovaForchetta(c, m.to)
      if (forchetta?.some((b) => b.tipo === 'k' || VALORE[b.tipo] >= 5)) {
        frasi.push(`Occhio alla forchetta: con ${sanItaliano(m.san)} attaccherebbe ${elenco(forchetta.map((b) => nomePezzo(b.tipo, b.casa)))}.`)
        break
      }
    }
  }
  const pericolo = pezziInPericolo(chess, io)
  for (const p of pericolo.slice(0, 2))
    frasi.push(
      chess.attackers(p.casa, io).length
        ? `${Maiuscola(nomePezzo(p.tipo, p.casa))} è attaccato da un pezzo che vale meno (${nomePezzo(p.da).replace(/^(il|la|l’) /, '')}).`
        : `${Maiuscola(nomePezzo(p.tipo, p.casa))} è attaccato e nessuno lo difende.`,
    )
  return frasi
}

/** Opportunità per chi è al tratto: pezzi avversari che si possono prendere gratis. */
export function occasioni(fen: string): string[] {
  const chess = new Chess(fen)
  const lui = avversario(chess.turn())
  return pezziInPericolo(chess, lui)
    .slice(0, 2)
    .map((p) => `${Maiuscola(nomePezzo(p.tipo))} dell’avversario in ${p.casa} è attaccato e ${chess.attackers(p.casa, lui).length ? 'vale più di chi lo attacca' : 'non è difeso'}.`)
}

/** La valutazione di Stockfish a parole. */
export function descriviValutazione(l: Pick<Linea, 'cp' | 'mate'>, mioColore?: Color): string {
  const chi = (bianco: boolean) => {
    const c: Color = bianco ? 'w' : 'b'
    return mioColore ? (c === mioColore ? 'tu' : 'il tuo avversario') : NOME_COLORE[c]
  }
  const verbo = (soggetto: string, io: string, altri: string) => (soggetto === 'tu' ? io : altri)
  if (l.mate !== null && l.mate !== 0) {
    const s = chi(l.mate > 0)
    const n = Math.abs(l.mate)
    return `${Maiuscola(s)} ${verbo(s, 'hai', 'ha')} un matto forzato in ${n} ${n === 1 ? 'mossa' : 'mosse'}.`
  }
  const cp = l.cp ?? 0
  const s = chi(cp > 0)
  const pedoni = Math.abs(cp) / 100
  const quanto = pedoni < 0.3 ? null : pedoni < 0.8 ? 'leggermente meglio' : pedoni < 1.6 ? 'in vantaggio' : pedoni < 3.5 ? 'in netto vantaggio' : 'in vantaggio decisivo'
  if (!quanto) return 'La posizione è in equilibrio.'
  const sei = verbo(s, 'sei', 'è')
  const stai = verbo(s, 'stai', 'sta')
  return pedoni < 0.8
    ? `${Maiuscola(s)} ${stai} ${quanto} (circa ${pedoni.toFixed(1).replace('.', ',')} pedoni).`
    : `${Maiuscola(s)} ${sei} ${quanto}: circa ${pedoni.toFixed(1).replace('.', ',')} pedoni.`
}

/** Perché una mossa è forte, con i temi tattici riconoscibili. */
export function motivoMossa(fen: string, uci: string, seguito: string[] = []): string[] {
  const chess = new Chess(fen)
  const m = giocaUci(chess, uci)
  if (!m) return []
  const frasi: string[] = []
  if (chess.isCheckmate()) return ['È scacco matto!']
  if (m.captured) frasi.push(`Cattura ${nomePezzo(m.captured).replace(/^il re$/, 're')}.`)
  if (m.promotion) frasi.push('Il pedone promuove.')
  if (chess.isCheck()) frasi.push('Dà scacco, così l’avversario non ha scelta.')
  const forchetta = trovaForchetta(chess, m.to)
  if (forchetta) frasi.push(`È una forchetta: attacca insieme ${elenco(forchetta.map((b) => nomePezzo(b.tipo, b.casa)))}.`)
  // attacca un pezzo che vale di più (o non difeso), che prima non era attaccato
  if (!forchetta) {
    const nemico = chess.turn()
    const prima = new Chess(fen)
    const bersagli = caseAttaccateDa(chess, m.to)
      .map((s) => ({ s, p: chess.get(s) }))
      .filter(({ s, p }) => p && p.color === nemico && p.type !== 'k' && (VALORE[p.type] > VALORE[m.piece] || !chess.attackers(s, nemico).length) && !prima.attackers(s, m.color).length)
    if (bersagli.length) frasi.push(`Attacca ${nomePezzo(bersagli[0].p!.type, bersagli[0].s)}.`)
  }
  // para una minaccia di matto
  const primaAltro = passaIlTurno(fen)
  if (primaAltro && primaAltro.moves({ verbose: true }).some((x) => matta(primaAltro.fen(), x.san))) {
    // dopo la mossa tocca all'avversario: ha ancora un matto?
    const ancora = chess.moves({ verbose: true }).some((x) => matta(chess.fen(), x.san))
    if (!ancora) frasi.push('Para la minaccia di matto.')
  }
  const linea = trovaLinea(chess, m.to)
  if (linea) frasi.push(linea.tipo === 'inchiodatura' ? `Inchioda ${nomePezzo(linea.davanti.tipo, linea.davanti.casa)} davanti a ${nomePezzo(linea.dietro.tipo)}.` : `È un’infilata: dopo ${nomePezzo(linea.davanti.tipo)} cade ${nomePezzo(linea.dietro.tipo, linea.dietro.casa)}.`)
  // il guadagno di materiale lungo la linea di Stockfish
  if (seguito.length) {
    const fine = new Chess(fen)
    const io = fine.turn()
    const inizio = bilancio(fine, io)
    for (const u of [uci, ...seguito.slice(0, 7)]) if (!giocaUci(fine, u)) break
    const guadagno = bilancio(fine, io) - inizio
    if (fine.isCheckmate()) frasi.push('La linea porta al matto.')
    else if (guadagno >= 2 && !m.captured) frasi.push(`Alla fine della combinazione guadagni circa ${guadagno} punti di materiale.`)
  }
  return frasi
}

/** Un indizio che non svela la mossa: quale pezzo guardare e che tipo di mossa cercare. */
export function indizio(fen: string, uci: string): string {
  const chess = new Chess(fen)
  const pezzo = chess.get(uci.slice(0, 2) as Square)
  const m = giocaUci(chess, uci)
  if (!pezzo || !m) return 'Guarda bene tutti gli scacchi e le catture.'
  const tipo = chess.isCheckmate() ? 'una mossa che dà matto' : chess.isCheck() ? 'uno scacco' : m.captured ? 'una cattura' : 'una mossa tranquilla ma forte'
  return `Prova a muovere ${nomePezzo(pezzo.type)}: cerca ${tipo}.`
}

/** La migliore mossa di Stockfish, spiegata. */
export function spiegaMigliore(fen: string, l: Linea, mioColore?: Color): string {
  if (!l.pv.length) return 'Non ci sono mosse: la partita è finita.'
  const chess = new Chess(fen)
  const sanLinea: string[] = []
  for (const u of l.pv.slice(0, 5)) {
    const m = giocaUci(chess, u)
    if (!m) break
    sanLinea.push(sanItaliano(m.san))
  }
  const motivi = motivoMossa(fen, l.pv[0], l.pv.slice(1))
  return [
    `La mossa migliore è ${sanLinea[0]}.`,
    ...motivi,
    sanLinea.length > 1 ? `Una continuazione possibile: ${sanLinea.join(' ')}.` : '',
    descriviValutazione(l, mioColore),
  ]
    .filter(Boolean)
    .join(' ')
}

type Fase = 'apertura' | 'mediogioco' | 'finale'

export function fase(chess: Chess): Fase {
  const pezzi = materiale(chess, 'w') + materiale(chess, 'b')
  const numero = chess.moveNumber()
  if (pezzi <= 26) return 'finale'
  if (numero <= 10 && sviluppati(chess, 'w') + sviluppati(chess, 'b') < 7) return 'apertura'
  return 'mediogioco'
}

const CASE_INIZIALI: Record<Color, Record<string, PieceSymbol>> = {
  w: { b1: 'n', g1: 'n', c1: 'b', f1: 'b' },
  b: { b8: 'n', g8: 'n', c8: 'b', f8: 'b' },
}

function sviluppati(chess: Chess, c: Color): number {
  return Object.entries(CASE_INIZIALI[c]).filter(([s, t]) => {
    const p = chess.get(s as Square)
    return !(p && p.color === c && p.type === t)
  }).length
}

function pedoniPassati(chess: Chess, c: Color): Square[] {
  const risultato: Square[] = []
  const nemico = avversario(c)
  for (const riga of chess.board())
    for (const p of riga) {
      if (!p || p.type !== 'p' || p.color !== c) continue
      const col = p.square.charCodeAt(0) - 97
      const tr = Number(p.square[1])
      let libero = true
      for (const riga2 of chess.board())
        for (const q of riga2) {
          if (!q || q.type !== 'p' || q.color !== nemico) continue
          const qc = q.square.charCodeAt(0) - 97
          const qr = Number(q.square[1])
          if (Math.abs(qc - col) <= 1 && (c === 'w' ? qr > tr : qr < tr)) libero = false
        }
      if (libero) risultato.push(p.square)
    }
  return risultato
}

/** Consigli di piano generali per chi è al tratto, secondo la fase della partita. */
export function piano(fen: string): string[] {
  const chess = new Chess(fen)
  const io = chess.turn()
  const f = fase(chess)
  const consigli: string[] = []
  const reMosso = (() => {
    const k = chess.board().flat().find((p) => p?.type === 'k' && p.color === io)
    return k ? k.square : null
  })()
  const arroccato = reMosso && ['g1', 'c1', 'b1', 'h1', 'g8', 'c8', 'b8', 'h8'].includes(reMosso)
  const diritti = chess.getCastlingRights(io)
  if (f === 'apertura') {
    consigli.push('Siamo in apertura: sviluppa i pezzi leggeri, controlla il centro e metti il re al sicuro.')
    const mancano = 4 - sviluppati(chess, io)
    if (mancano > 0) consigli.push(`Hai ancora ${mancano === 1 ? 'un pezzo leggero' : `${mancano} pezzi leggeri`} da sviluppare.`)
    if (!arroccato && (diritti.k || diritti.q)) consigli.push('Pensa ad arroccare presto.')
    consigli.push('Evita di muovere due volte lo stesso pezzo e di far uscire la donna troppo presto.')
  } else if (f === 'mediogioco') {
    consigli.push('Siamo nel mediogioco: cerca un piano.')
    if (!arroccato && !(diritti.k || diritti.q)) consigli.push('Il tuo re non è arroccato: tienilo d’occhio.')
    // colonne aperte per le torri
    const aperte: string[] = []
    for (const col of 'abcdefgh') {
      let pedoni = 0
      for (let r = 1; r <= 8; r++) if (chess.get(`${col}${r}` as Square)?.type === 'p') pedoni++
      if (!pedoni) aperte.push(col)
    }
    if (aperte.length) consigli.push(`${aperte.length === 1 ? 'La colonna' : 'Le colonne'} ${elenco(aperte)} ${aperte.length === 1 ? 'è aperta' : 'sono aperte'}: è un buon posto per le torri.`)
    const b = bilancio(chess, io)
    if (b >= 2) consigli.push('Hai più materiale: semplifica cambiando i pezzi, non i pedoni.')
    else if (b <= -2) consigli.push('Hai meno materiale: cerca complicazioni e attività, evita i cambi.')
    else consigli.push('Migliora il pezzo messo peggio e cerca le debolezze nel campo avversario.')
  } else {
    consigli.push('Siamo nel finale: il re diventa un pezzo d’attacco, portalo verso il centro.')
    const miei = pedoniPassati(chess, io)
    const suoi = pedoniPassati(chess, avversario(io))
    if (miei.length) consigli.push(`Hai ${miei.length === 1 ? `un pedone passato in ${miei[0]}` : `pedoni passati in ${elenco(miei)}`}: spingilo con l’aiuto del re e delle torri.`)
    if (suoi.length) consigli.push(`L’avversario ha ${suoi.length === 1 ? `un pedone passato in ${suoi[0]}` : `pedoni passati in ${elenco(suoi)}`}: bloccalo con un pezzo.`)
    consigli.push('Le torri stanno bene dietro i pedoni passati.')
  }
  return consigli
}

/** La mossa (SAN italiana) da una UCI, o null. */
export function sanDa(fen: string, uci: string): string | null {
  const m: Move | null = giocaUci(new Chess(fen), uci)
  return m ? sanItaliano(m.san) : null
}

/** Linea UCI → SAN italiana. */
export function lineaSan(fen: string, pv: string[], n = 6): string[] {
  const c = new Chess(fen)
  const out: string[] = []
  for (const u of pv.slice(0, n)) {
    const m = giocaUci(c, u)
    if (!m) break
    out.push(sanItaliano(m.san))
  }
  return out
}
