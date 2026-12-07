/**
 * Lettura dei messaggi UCI di Stockfish. Le valutazioni arrivano dal punto di vista
 * di chi muove: qui le convertiamo sempre dal punto di vista del Bianco.
 */
export interface Linea {
  cp: number | null // centipedoni, Bianco positivo
  mate: number | null // matto in N mosse, positivo = matta il Bianco
  pv: string[] // mosse in UCI (e2e4, e7e8q)
}

export interface InfoUci {
  profondita: number
  multipv: number
  linea: Linea
}

/** Interpreta una riga "info depth ... score ... pv ...". Null se non contiene una valutazione completa. */
export function leggiInfo(riga: string, turno: 'w' | 'b'): InfoUci | null {
  if (!riga.startsWith('info ') || !riga.includes(' score ') || !riga.includes(' pv ')) return null
  // Le valutazioni parziali (lowerbound/upperbound) non sono affidabili
  if (/ (lowerbound|upperbound)( |$)/.test(riga)) return null
  const t = riga.split(/\s+/)
  let profondita = 0
  let multipv = 1
  let cp: number | null = null
  let mate: number | null = null
  let pv: string[] = []
  for (let i = 0; i < t.length; i++) {
    if (t[i] === 'depth') profondita = +t[++i]
    else if (t[i] === 'multipv') multipv = +t[++i]
    else if (t[i] === 'score') {
      const tipo = t[++i]
      const v = +t[++i]
      if (tipo === 'cp') cp = v
      else if (tipo === 'mate') mate = v
    } else if (t[i] === 'pv') {
      pv = t.slice(i + 1)
      break
    }
  }
  if (cp === null && mate === null) return null
  const segno = turno === 'w' ? 1 : -1
  return {
    profondita,
    multipv,
    linea: { cp: cp === null ? null : cp * segno, mate: mate === null ? null : mate * segno, pv },
  }
}

/** "bestmove e2e4 ponder e7e5" → "e2e4" ("(none)" se non ci sono mosse). */
export function leggiBestmove(riga: string): string | null {
  const m = riga.match(/^bestmove\s+(\S+)/)
  return m ? m[1] : null
}
