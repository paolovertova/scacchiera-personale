import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'scuro' | 'chiaro' | 'sistema'
export type TemaScacchiera = 'legno' | 'ghiaccio' | 'torneo' | 'ardesia'
export type SetPezzi = 'cburnett' | 'merida' | 'chessnut'

export interface Impostazioni {
  tema: Tema
  scacchiera: TemaScacchiera
  pezzi: SetPezzi
  suoni: boolean
  animazioni: boolean
  coordinate: boolean
  /** Il nome con cui l'app ti saluta. */
  nome: string
  usernameChessCom: string
  usernameLichess: string
  profondita: number
  puzzlePerSessione: number
  soloValutate: boolean
  /** L'allenatore Alfio: compare, commenta da solo, chiave gratuita di Gemini per le domande libere. */
  allenatore: boolean
  allenatoreParla: boolean
  chiaveGemini: string
  modelloGemini: string
  /** Con il cloud attivo: chiede email e password all'apertura dell'app. */
  richiediAccesso: boolean
}

export const PREDEFINITE: Impostazioni = {
  tema: 'scuro',
  scacchiera: 'legno',
  pezzi: 'cburnett',
  suoni: true,
  animazioni: true,
  coordinate: true,
  nome: 'Paolo Vertova',
  usernameChessCom: '',
  usernameLichess: '',
  profondita: 15,
  puzzlePerSessione: 10,
  soloValutate: false,
  richiediAccesso: false,
  allenatore: true,
  allenatoreParla: true,
  chiaveGemini: '',
  modelloGemini: '',
}

interface StatoImpostazioni extends Impostazioni {
  imposta: <K extends keyof Impostazioni>(chiave: K, valore: Impostazioni[K]) => void
  ripristina: () => void
}

/** Impostazioni dell'app, salvate nel localStorage del dispositivo. */
export const useImpostazioni = create<StatoImpostazioni>()(
  persist(
    (set) => ({
      ...PREDEFINITE,
      imposta: (chiave, valore) => set({ [chiave]: valore } as Partial<Impostazioni>),
      ripristina: () => set(PREDEFINITE),
    }),
    { name: 'scacchiera-impostazioni', version: 1 },
  ),
)

/** Limiti ragionevoli per i valori numerici modificabili dall'utente. */
export const limita = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)))
