import { BarChart3, BookOpen, CalendarCheck, GraduationCap, Home, ListChecks, Puzzle, type LucideIcon } from 'lucide-react'

export interface VoceNav {
  percorso: string
  nome: string
  icona: LucideIcon
}

/** Le sezioni principali, nello stesso ordine su sidebar e barra in basso. */
export const VOCI_NAV: VoceNav[] = [
  { percorso: '/', nome: 'Oggi', icona: Home },
  { percorso: '/piano', nome: 'Piano', icona: CalendarCheck },
  { percorso: '/partite', nome: 'Partite', icona: ListChecks },
  { percorso: '/puzzle', nome: 'Puzzle', icona: Puzzle },
  { percorso: '/aperture', nome: 'Aperture', icona: BookOpen },
  { percorso: '/impara', nome: 'Impara', icona: GraduationCap },
  { percorso: '/statistiche', nome: 'Statistiche', icona: BarChart3 },
]
