/**
 * Traduzione in italiano dei nomi delle aperture (Chess.com e Lichess li danno in inglese).
 * Prima le famiglie (nomi composti), poi le parole comuni; il resto (nomi propri) resta com'è.
 */
const FAMIGLIE: [RegExp, string][] = [
  [/Sicilian Defen[cs]e/i, 'Difesa Siciliana'],
  [/French Defen[cs]e/i, 'Difesa Francese'],
  [/Caro[- ]Kann Defen[cs]e/i, 'Difesa Caro-Kann'],
  [/Scandinavian Defen[cs]e/i, 'Difesa Scandinava'],
  [/Pirc Defen[cs]e/i, 'Difesa Pirc'],
  [/Modern Defen[cs]e/i, 'Difesa Moderna'],
  [/Alekhine'?s? Defen[cs]e/i, 'Difesa Alekhine'],
  [/Philidor Defen[cs]e/i, 'Difesa Philidor'],
  [/Petrov'?s? Defen[cs]e|Russian Game/i, 'Difesa Russa (Petrov)'],
  [/Owen'?s? Defen[cs]e/i, 'Difesa Owen'],
  [/Nimzowitsch Defen[cs]e/i, 'Difesa Nimzowitsch'],
  [/Slav Defen[cs]e/i, 'Difesa Slava'],
  [/Semi[- ]Slav Defen[cs]e/i, 'Difesa Semi-Slava'],
  [/King'?s Indian Defen[cs]e/i, 'Difesa Est-Indiana'],
  [/Queen'?s Indian Defen[cs]e/i, 'Difesa Ovest-Indiana'],
  [/Nimzo[- ]Indian Defen[cs]e/i, 'Difesa Nimzo-Indiana'],
  [/Gr[uü]nfeld Defen[cs]e/i, 'Difesa Grünfeld'],
  [/Dutch Defen[cs]e/i, 'Difesa Olandese'],
  [/Benoni Defen[cs]e/i, 'Difesa Benoni'],
  [/Indian Defen[cs]e/i, 'Difesa Indiana'],
  [/Two Knights Defen[cs]e/i, 'Difesa dei due cavalli'],
  [/Italian Game/i, 'Partita Italiana'],
  [/Giuoco Piano/i, 'Giuoco Piano'],
  [/Ruy Lopez|Spanish Game/i, 'Partita Spagnola'],
  [/Scotch Game/i, 'Partita Scozzese'],
  [/Four Knights Game/i, 'Partita dei quattro cavalli'],
  [/Three Knights Opening/i, 'Apertura dei tre cavalli'],
  [/Vienna Game/i, 'Partita Viennese'],
  [/King'?s Gambit/i, 'Gambetto di Re'],
  [/Evans Gambit/i, 'Gambetto Evans'],
  [/Danish Gambit/i, 'Gambetto Danese'],
  [/Queen'?s Gambit Declined/i, 'Gambetto di Donna rifiutato'],
  [/Queen'?s Gambit Accepted/i, 'Gambetto di Donna accettato'],
  [/Queen'?s Gambit/i, 'Gambetto di Donna'],
  [/London System/i, 'Sistema Londra'],
  [/Colle System/i, 'Sistema Colle'],
  [/Catalan Opening/i, 'Apertura Catalana'],
  [/English Opening/i, 'Apertura Inglese'],
  [/R[eé]ti Opening/i, 'Apertura Réti'],
  [/Bishop'?s Opening/i, "Apertura d'alfiere"],
  [/Center Game/i, 'Partita del centro'],
  [/Ponziani Opening/i, 'Apertura Ponziani'],
  [/Queen'?s Pawn Opening|Queen'?s Pawn Game/i, 'Apertura di pedone di donna'],
  [/King'?s Pawn Opening|King'?s Pawn Game/i, 'Apertura di pedone di re'],
  [/Bird'?s? Opening/i, 'Apertura Bird'],
  [/Van'?t Kruijs Opening/i, "Apertura Van't Kruijs"],
  [/Polish Opening/i, 'Apertura Polacca'],
  [/Philidor/i, 'Philidor'],
  [/Fool'?s Mate/i, 'Matto dell’imbecille'],
  [/Scholar'?s Mate/i, 'Matto del barbiere'],
]

const NOMI_TIPO: Record<string, string> = { variation: 'variante', defense: 'difesa', defence: 'difesa', attack: 'attacco', gambit: 'gambetto', system: 'sistema', line: 'linea' }

/** "Najdorf Variation" → "variante Najdorf" (in italiano il tipo viene prima del nome). */
function nomeProprio(s: string) {
  return s.replace(/([A-Z][\w'’.-]*(?: [A-Z][\w'’.-]*)*) (Variation|Defen[cs]e|Attack|Gambit|System|Line)\b/g, (_, nome: string, tipo: string) => `${NOMI_TIPO[tipo.toLowerCase()]} ${nome}`)
}

const PAROLE: [RegExp, string][] = [
  [/\bExchange Variation\b/gi, 'variante di cambio'],
  [/\bAdvance Variation\b/gi, 'variante di spinta'],
  [/\bClassical Variation\b/gi, 'variante classica'],
  [/\bMain Line\b/gi, 'linea principale'],
  [/\bAccelerated\b/gi, 'accelerata'],
  [/\bDeclined\b/gi, 'rifiutato'],
  [/\bAccepted\b/gi, 'accettato'],
  [/\bVariation\b/gi, 'variante'],
  [/\bAttack\b/gi, 'attacco'],
  [/\bGambit\b/gi, 'gambetto'],
  [/\bDefen[cs]e\b/gi, 'difesa'],
  [/\bSystem\b/gi, 'sistema'],
  [/\bOpening\b/gi, 'apertura'],
  [/\bGame\b/gi, 'partita'],
  [/\bLine\b/gi, 'linea'],
  [/\bClassical\b/gi, 'classica'],
  [/\bModern\b/gi, 'moderna'],
  [/\bOld\b/gi, 'antica'],
  [/\bClosed\b/gi, 'chiusa'],
  [/\bOpen\b/gi, 'aperta'],
  [/\bwith\b/gi, 'con'],
]

/** "Caro Kann Defense Advance Variation" → "Difesa Caro-Kann: variante di spinta". Idempotente. */
export function traduciApertura(nome?: string): string | undefined {
  if (!nome) return nome
  let n = nome.replace(/\s+/g, ' ').trim()
  for (const [re, it] of FAMIGLIE) {
    const m = n.match(re)
    if (m && m.index !== undefined) {
      const prima = n.slice(0, m.index).trim()
      let resto = n.slice(m.index + m[0].length).replace(/^[\s:,]+/, '').replace(/^(Opening|Game)\b\s*/i, '')
      for (const [r, p] of PAROLE.slice(0, 3)) resto = resto.replace(r, p) // varianti con nome italiano
      resto = nomeProprio(resto)
      for (const [r, p] of PAROLE) resto = resto.replace(r, p)
      n = (prima ? `${prima} ` : '') + it + (resto ? `: ${resto}` : '')
      return n
    }
  }
  for (const [r, p] of PAROLE) n = n.replace(r, p)
  return n.charAt(0).toUpperCase() + n.slice(1)
}
