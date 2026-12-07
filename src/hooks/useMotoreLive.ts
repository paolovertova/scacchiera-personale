import { useEffect, useState } from 'react'
import { Motore, type Valutazione } from '../lib/motore/motore'

// Motore per l'uso interattivo (varianti, Riprova, partite contro il computer)
let interattivo: Motore | null = null
export function motoreInterattivo(): Motore {
  if (!interattivo) interattivo = new Motore()
  return interattivo
}

/**
 * Valutazione "dal vivo" di una posizione: si aggiorna mentre Stockfish va in profondità.
 * Con fen = null il motore resta fermo.
 */
export function useMotoreLive(fen: string | null, profondita = 18, multipv = 1) {
  const [stato, setStato] = useState<{ fen: string | null; valutazione: Valutazione | null; finita: boolean }>({ fen: null, valutazione: null, finita: false })

  useEffect(() => {
    if (!fen) return
    let attivo = true
    const m = motoreInterattivo()
    m.cerca(fen, {
      profondita,
      multipv,
      tempo: 12000,
      onInfo: (v) => attivo && setStato({ fen, valutazione: v, finita: false }),
    })
      .then((r) => attivo && !r.interrotta && setStato({ fen, valutazione: r.valutazione, finita: true }))
      .catch(() => attivo && setStato({ fen, valutazione: null, finita: true }))
    return () => {
      attivo = false
    }
  }, [fen, profondita, multipv])

  // Una valutazione di un'altra posizione non vale per questa
  return stato.fen === fen ? stato : { fen, valutazione: null, finita: false }
}
