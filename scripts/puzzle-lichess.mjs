// Prepara i pacchetti di esercizi dal database dei puzzle di Lichess (licenza CC0).
// Uso: zstd -dc lichess_db_puzzle.csv.zst | node scripts/puzzle-lichess.mjs public/puzzle
// Per ogni tema tiene i puzzle più popolari e giocati, distribuiti per fasce di 100 punti di rating.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const cartella = process.argv[2] ?? 'public/puzzle'
const TEMI = JSON.parse(readFileSync(new URL('../src/lib/impara/temi-lichess.json', import.meta.url), 'utf8'))
const MIN = 400
const MAX = 2200 // esclusa
const PER_FASCIA = Number(process.env.PER_FASCIA ?? 40)
const FASCE = (MAX - MIN) / 100

/** tema → fasce → puzzle tenuti (i più popolari) */
const scelti = new Map(TEMI.map((t) => [t, Array.from({ length: FASCE }, () => [])]))
// pacchetto misto per i puzzle a punteggio: tutti i temi, fasce di 50 punti
const MIX_FASCE = (MAX - MIN) / 50
const MIX_PER_FASCIA = Number(process.env.MIX_PER_FASCIA ?? 100)
const mix = Array.from({ length: MIX_FASCE }, () => [])
let lette = 0

const righe = createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const riga of righe) {
  if (lette++ === 0 && riga.startsWith('PuzzleId')) continue
  const c = riga.split(',')
  if (c.length < 8) continue
  const [id, fen, mosse, r, dev, pop, giocate, temi] = c
  const rating = Number(r)
  if (!(rating >= MIN && rating < MAX)) continue
  if (Number(dev) > 90 || Number(pop) < 80 || Number(giocate) < 300) continue
  const punteggio = Number(pop) * 1000 + Math.min(999, Number(giocate) / 100)
  const fascia = Math.floor((rating - MIN) / 100)
  const fm = mix[Math.floor((rating - MIN) / 50)]
  const vm = { p: [id, fen, mosse, rating], s: punteggio }
  if (fm.length < MIX_PER_FASCIA) fm.push(vm)
  else {
    let peggiore = 0
    for (let i = 1; i < fm.length; i++) if (fm[i].s < fm[peggiore].s) peggiore = i
    if (fm[peggiore].s < punteggio) fm[peggiore] = vm
  }
  for (const t of temi.split(' ')) {
    const f = scelti.get(t)?.[fascia]
    if (!f) continue
    const voce = { p: [id, fen, mosse, rating], s: punteggio }
    if (f.length < PER_FASCIA) f.push(voce)
    else {
      // sostituisce il meno popolare
      let peggiore = 0
      for (let i = 1; i < f.length; i++) if (f[i].s < f[peggiore].s) peggiore = i
      if (f[peggiore].s < punteggio) f[peggiore] = voce
    }
  }
}

mkdirSync(cartella, { recursive: true })
const indice = {}
for (const [tema, fasce] of scelti) {
  const lista = fasce.flat().map((v) => v.p).sort((a, b) => a[3] - b[3])
  if (!lista.length) continue
  indice[tema] = lista.length
  writeFileSync(`${cartella}/${tema}.json`, JSON.stringify(lista))
}
writeFileSync(`${cartella}/mix.json`, JSON.stringify(mix.flat().map((v) => v.p).sort((a, b) => a[3] - b[3])))
writeFileSync(`${cartella}/indice.json`, JSON.stringify({ creato: new Date().toISOString().slice(0, 10), temi: indice }))
console.log(`Righe lette: ${lette}. Temi: ${Object.keys(indice).length}. Puzzle: ${Object.values(indice).reduce((s, n) => s + n, 0)}`)
