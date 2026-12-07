/**
 * La voce di Franci: sintesi vocale del dispositivo (gratis, senza Internet su iPad e iPhone).
 * La notazione degli scacchi viene letta a parole: «Cxe5+» → «cavallo prende e5, scacco».
 */
const PEZZI: Record<string, string> = { R: 're', D: 'donna', T: 'torre', A: 'alfiere', C: 'cavallo', K: 're', Q: 'donna', B: 'alfiere', N: 'cavallo' }

/** Una mossa in notazione algebrica (italiana o inglese) detta a parole. */
function mossaAParole(san: string): string {
  if (san.startsWith('O-O-O')) return 'arrocco lungo' + (san.endsWith('#') ? ', matto' : san.endsWith('+') ? ', scacco' : '')
  if (san.startsWith('O-O')) return 'arrocco corto' + (san.endsWith('#') ? ', matto' : san.endsWith('+') ? ', scacco' : '')
  const m = /^([RDTACKQBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([RDTACQBN]))?([+#])?$/.exec(san)
  if (!m) return san
  const [, pezzo, da, presa, casa, promo, fine] = m
  const parti = [pezzo ? PEZZI[pezzo] : da && presa ? `pedone ${da}` : 'pedone']
  if (pezzo && da) parti.push(da)
  parti.push(presa ? `prende ${casa}` : casa)
  if (promo) parti.push(`e promuove a ${PEZZI[promo]}`)
  if (fine === '+') parti.push(', scacco')
  if (fine === '#') parti.push(', matto')
  return parti.join(' ').replace(' ,', ',')
}

/** Il testo pulito per la voce: niente markdown, mosse a parole, numeri di mossa tolti. */
export function perLaVoce(testo: string): string {
  return testo
    .replace(/[*_`#>]+(?=\S)|(?<=\S)[*_`]+/g, '')
    .replace(/\b\d+\.(\.\.)?\s*(?=[RDTACKQBNa-hO])/g, '')
    .replace(/\b(O-O-O|O-O|[RDTACKQBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[RDTACQBN])?[+#]?)(?=[\s,.;:!?)]|$)/g, (s) => mossaAParole(s))
    .replace(/\s+/g, ' ')
    .trim()
}

const sintesi = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

let voceItaliana: SpeechSynthesisVoice | null | undefined
function scegliVoce() {
  const s = sintesi()
  if (!s) return null
  if (voceItaliana) return voceItaliana
  const voci = s.getVoices().filter((v) => v.lang.toLowerCase().startsWith('it'))
  voceItaliana = voci.find((v) => v.localService && /alice|federica|luca|paola/i.test(v.name)) ?? voci.find((v) => v.localService) ?? voci[0] ?? null
  return voceItaliana
}

export const voceDisponibile = () => !!sintesi()

/** iPhone e iPad parlano solo dopo un tocco: la prima frase (vuota) va detta durante un gesto. */
let sbloccata = false
export function sbloccaVoce() {
  const s = sintesi()
  if (!s || sbloccata) return
  sbloccata = true
  const u = new SpeechSynthesisUtterance('')
  u.volume = 0
  s.speak(u)
}

export function parla(testo: string) {
  const s = sintesi()
  if (!s) return
  s.cancel()
  const u = new SpeechSynthesisUtterance(perLaVoce(testo))
  u.lang = 'it-IT'
  const v = scegliVoce()
  if (v) u.voice = v
  u.rate = 1.03
  s.speak(u)
}

export function stopVoce() {
  sintesi()?.cancel()
}
