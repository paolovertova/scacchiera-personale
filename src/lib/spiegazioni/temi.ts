import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import { avversario, bilancio, caseAttaccate, giocaUci, VALORE } from './geometria'

/** Un bersaglio: un pezzo attaccato (casa e tipo). */
export interface Bersaglio {
  casa: string
  tipo: PieceSymbol
}

/**
 * Forchetta: il pezzo in `da` attacca almeno due bersagli che valgono qualcosa
 * (il re, pezzi più preziosi dell'attaccante, o pezzi non difesi).
 */
export function trovaForchetta(chess: Chess, da: string): Bersaglio[] | null {
  const attaccante = chess.get(da as Square)
  if (!attaccante) return null
  const nemico = avversario(attaccante.color)
  const bersagli: Bersaglio[] = []
  for (const s of caseAttaccate(chess, da)) {
    const p = chess.get(s)
    if (!p || p.color !== nemico || p.type === 'p') continue
    const difeso = chess.attackers(s, nemico).length > 0
    if (p.type === 'k' || VALORE[p.type] > VALORE[attaccante.type] || !difeso) bersagli.push({ casa: s, tipo: p.type })
  }
  // L'attaccante non deve poter essere preso gratis, altrimenti la forchetta non funziona
  const presoGratis = chess.attackers(da as Square, nemico).length > 0 && chess.attackers(da as Square, attaccante.color).length === 0
  return bersagli.length >= 2 && !presoGratis ? bersagli : null
}

export interface Linea {
  tipo: 'inchiodatura' | 'infilata'
  davanti: Bersaglio
  dietro: Bersaglio
}

/**
 * Inchiodatura o infilata creata dal pezzo a lungo raggio in `da`:
 * sulla stessa linea ci sono due pezzi avversari uno dietro l'altro.
 * Inchiodatura: davanti vale meno di dietro (o dietro c'è il re). Infilata: il contrario.
 */
export function trovaLinea(chess: Chess, da: string): Linea | null {
  const p = chess.get(da as Square)
  if (!p || !['b', 'r', 'q'].includes(p.type)) return null
  const nemico = avversario(p.color)
  const direzioni = [
    ...(p.type !== 'r' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : []),
    ...(p.type !== 'b' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : []),
  ]
  const [c0, r0] = [da.charCodeAt(0) - 97, Number(da[1]) - 1]
  for (const [dx, dy] of direzioni) {
    const trovati: Bersaglio[] = []
    let x = c0 + dx
    let y = r0 + dy
    while (x >= 0 && x < 8 && y >= 0 && y < 8 && trovati.length < 2) {
      const s = `${'abcdefgh'[x]}${y + 1}` as Square
      const q = chess.get(s)
      if (q) {
        if (q.color !== nemico) break
        trovati.push({ casa: s, tipo: q.type })
      }
      x += dx
      y += dy
    }
    if (trovati.length < 2) continue
    const [davanti, dietro] = trovati
    if (davanti.tipo === 'p' && dietro.tipo !== 'k') continue
    const vDavanti = VALORE[davanti.tipo]
    const vDietro = VALORE[dietro.tipo]
    if (vDietro > vDavanti && (dietro.tipo === 'k' || vDietro > VALORE[p.type])) return { tipo: 'inchiodatura', davanti, dietro }
    if (vDavanti > vDietro && vDietro >= 3 && (davanti.tipo === 'k' || vDavanti > VALORE[p.type])) return { tipo: 'infilata', davanti, dietro }
  }
  return null
}

/**
 * Attacco di scoperta: dopo la mossa, un ALTRO pezzo di chi ha mosso attacca il re
 * o un pezzo prezioso che prima non attaccava (la linea si è aperta).
 */
export function trovaScoperta(prima: Chess, dopo: Chess, mossaDa: string, mossaA: string): Bersaglio | null {
  const colore = dopo.get(mossaA as Square)?.color
  if (!colore) return null
  const nemico = avversario(colore)
  for (const riga of dopo.board()) {
    for (const p of riga) {
      if (!p || p.color !== colore || p.square === mossaA || !['b', 'r', 'q'].includes(p.type)) continue
      const oraAttacca = caseAttaccate(dopo, p.square)
      const primaAttaccava = new Set(caseAttaccate(prima, p.square))
      for (const s of oraAttacca) {
        const bersaglio = dopo.get(s)
        if (!bersaglio || bersaglio.color !== nemico || primaAttaccava.has(s)) continue
        if (bersaglio.type === 'k' || VALORE[bersaglio.type] > VALORE[p.type]) {
          // Deve essere davvero la casa liberata ad aprire la linea
          if (mossaDa !== s) return { casa: s, tipo: bersaglio.type }
        }
      }
    }
  }
  return null
}

/**
 * Segue una linea di mosse finché le catture si esauriscono e misura il materiale
 * guadagnato o perso da `colore`. Restituisce anche le mosse giocate (SAN).
 */
export function esitoLinea(fen: string, linea: string[], colore: Color, minimo = 2, massimo = 10) {
  const c = new Chess(fen)
  const inizio = bilancio(c, colore)
  const san: string[] = []
  let promozione = false
  for (let i = 0; i < Math.min(linea.length, massimo); i++) {
    const m = giocaUci(c, linea[i])
    if (!m) break
    san.push(m.san)
    if (m.promotion) promozione = true
    // Mi fermo quando la mossa successiva non è una cattura (posizione "tranquilla")
    const prossima = linea[i + 1]
    if (i + 1 >= minimo && (!prossima || !c.get(prossima.slice(2, 4) as Square))) break
  }
  return { delta: bilancio(c, colore) - inizio, san, promozione, fen: c.fen() }
}

/** Matto sulla prima traversa: il re è sul bordo e il pezzo che dà matto è sulla stessa traversa. */
export function mattoSullaTraversa(fenFinale: string): boolean {
  const c = new Chess(fenFinale)
  if (!c.isCheckmate()) return false
  const lato = c.turn()
  const re = c.board().flat().find((p) => p && p.type === 'k' && p.color === lato)
  if (!re) return false
  const traversa = lato === 'w' ? '1' : '8'
  if (re.square[1] !== traversa) return false
  return c.attackers(re.square, avversario(lato)).some((s) => s[1] === traversa && ['r', 'q'].includes(c.get(s)!.type))
}
