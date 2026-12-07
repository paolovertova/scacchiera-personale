import type { Fase } from '../../db/db'

/** Conta pezzi (non pedoni né re) e pezzi rimasti sulla prima traversa di ogni colore. */
function contaPezzi(fen: string) {
  const righe = fen.split(' ')[0].split('/')
  let pezzi = 0
  for (const r of righe) for (const c of r) if ('nbrqNBRQ'.includes(c)) pezzi++
  const traversa = (r: string, re: RegExp) => [...r].filter((c) => re.test(c)).length
  return { pezzi, primaBianco: traversa(righe[7], /[NBRQK]/), primaNero: traversa(righe[0], /[nbrqk]/) }
}

/**
 * Dove iniziano mediogioco e finale (indici di posizione), come il "Divider" di Lichess in versione semplice:
 * il mediogioco inizia quando restano ≤10 pezzi o una prima traversa si svuota; il finale quando restano ≤6 pezzi.
 */
export function dividiFasi(fens: string[]): { mediogioco: number | null; finale: number | null } {
  let mediogioco: number | null = null
  let finale: number | null = null
  fens.forEach((fen, i) => {
    const c = contaPezzi(fen)
    if (mediogioco === null && (c.pezzi <= 10 || c.primaBianco < 4 || c.primaNero < 4)) mediogioco = i
    if (finale === null && c.pezzi <= 6) finale = i
  })
  if (finale !== null && (mediogioco === null || mediogioco > finale)) mediogioco = finale
  return { mediogioco, finale }
}

/** Fase della posizione di indice i. */
export function faseDi(i: number, d: { mediogioco: number | null; finale: number | null }): Fase {
  if (d.finale !== null && i >= d.finale) return 'finale'
  if (d.mediogioco !== null && i >= d.mediogioco) return 'mediogioco'
  return 'apertura'
}
