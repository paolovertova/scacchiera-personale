import { useEffect, useRef } from 'react'

/** Frecce della tastiera per scorrere le mosse (computer e iPad con tastiera). */
export function useTastiMosse(indice: number, totale: number, vai: (i: number) => void) {
  const stato = useRef({ indice, totale, vai })
  useEffect(() => {
    stato.current = { indice, totale, vai }
  })
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
      const { indice: i, totale: n, vai: v } = stato.current
      if (e.key === 'ArrowLeft') v(i - 1)
      else if (e.key === 'ArrowRight') v(i + 1)
      else if (e.key === 'Home' || e.key === 'ArrowUp') v(0)
      else if (e.key === 'End' || e.key === 'ArrowDown') v(n)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  }, [])
}
