import type { Cadenza, Partita, Risultato } from '../../db/db'

export interface Filtri {
  testo: string
  cadenza: Cadenza | 'tutte'
  risultato: Risultato | 'tutti'
  colore: 'w' | 'b' | 'tutti'
  soloValutate: boolean
}

export const FILTRI_VUOTI: Filtri = { testo: '', cadenza: 'tutte', risultato: 'tutti', colore: 'tutti', soloValutate: false }

const normalizza = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Filtra e ordina le partite, dalla più recente. La ricerca guarda avversario, apertura ed ECO. */
export function filtraPartite(partite: Partita[], f: Filtri): Partita[] {
  const testo = normalizza(f.testo.trim())
  return partite
    .filter(
      (p) =>
        (f.cadenza === 'tutte' || p.cadenza === f.cadenza) &&
        (f.risultato === 'tutti' || p.risultato === f.risultato) &&
        (f.colore === 'tutti' || p.colore === f.colore) &&
        (!f.soloValutate || p.valutata) &&
        (!testo || normalizza(`${p.avversario} ${p.apertura ?? ''} ${p.eco ?? ''}`).includes(testo)),
    )
    .sort((a, b) => b.data - a.data)
}

/** Riepilogo per l'intestazione: vinte, perse, patte. */
export function riepilogo(partite: Partita[]) {
  const r = { vinte: 0, perse: 0, patte: 0 }
  for (const p of partite) {
    if (p.risultato === 'vinta') r.vinte++
    else if (p.risultato === 'persa') r.perse++
    else if (p.risultato === 'patta') r.patte++
  }
  return r
}
