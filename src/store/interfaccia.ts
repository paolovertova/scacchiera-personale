import { create } from 'zustand'

/** Stato dell'interfaccia che non va salvato (es. modalità concentrazione). */
interface StatoInterfaccia {
  concentrazione: boolean
  setConcentrazione: (v: boolean) => void
}

export const useInterfaccia = create<StatoInterfaccia>()((set) => ({
  concentrazione: false,
  setConcentrazione: (v) => set({ concentrazione: v }),
}))
