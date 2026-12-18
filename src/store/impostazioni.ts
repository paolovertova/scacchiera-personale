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
  /** Difficoltà dei puzzle: 1 facile (basta la prima mossa), 2 media, 3 difficile. */
  livelloPuzzle: 1 | 2 | 3
  soloValutate: boolean
  /** Scarica e analizza da solo le partite nuove. */
  analisiAutomatica: boolean
  /** L'allenatore Franci: compare, commenta da solo, chiave gratuita di Gemini per le domande libere. */
  allenatore: boolean
  allenatoreParla: boolean
  /** Franci legge ad alta voce quello che dice. */
  allenatoreVoce: boolean
  chiaveGemini: string
  modelloGemini: string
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
  livelloPuzzle: 1,
  soloValutate: false,
  analisiAutomatica: true,
  allenatore: true,
  allenatoreParla: true,
  allenatoreVoce: true,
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
