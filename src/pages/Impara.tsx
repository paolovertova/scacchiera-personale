import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, BookOpen, Play } from 'lucide-react'
import { Link } from 'react-router'
import { Scacchiera } from '../components/board/Scacchiera'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { db } from '../db/db'
import { LEZIONI, type Lezione } from '../lib/impara/lezioni'

export const chiaveProgressi = (id: string) => `impara:${id}`

/** Quanti miei puzzle rientrano in una lezione. */
export const mieiPerLezione = (l: Lezione, temiPuzzle: string[][]) => temiPuzzle.filter((t) => t.some((x) => (l.temi as string[]).includes(x))).length

/** Lezioni brevi sui temi tattici e sui finali, ordinate in base ai miei errori. */
export default function Impara() {
  const temiPuzzle = useLiveQuery(async () => (await db.puzzle.toArray()).map((p) => p.temi), []) ?? []
  const progressi = useLiveQuery(async () => {
    const righe = await db.meta.where('chiave').startsWith('impara:').toArray()
    return new Map(righe.map((r) => [r.chiave, (r.valore as string[]).length]))
  }, [])
  const conteggi = LEZIONI.map((l) => ({ l, miei: mieiPerLezione(l, temiPuzzle) }))
  const percorso = conteggi.filter((x) => x.miei > 0).sort((a, b) => b.miei - a.miei).slice(0, 3)
  const totaleMiei = temiPuzzle.length

  return (
    <>
      <IntestazionePagina titolo="Impara" sottotitolo="Lezioni brevi, esempi animati ed esercizi presi prima dalle tue partite." />
      <Card className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          <p className="text-[12px] font-semibold tracking-wide text-mut uppercase">Percorso consigliato</p>
          {percorso.length ? (
            <>
              <h2 className="text-[20px] leading-snug font-bold">
                {Math.round((percorso[0].miei / Math.max(1, totaleMiei)) * 100)}% dei tuoi puzzle riguarda “{percorso[0].l.titolo.toLowerCase()}”: inizia da qui
              </h2>
              <p className="text-sm text-mut">Ordinato in base ai temi su cui sbagli di più nelle tue partite.</p>
            </>
          ) : (
            <>
              <h2 className="text-[20px] leading-snug font-bold">Inizia dai pezzi in presa e dalla forchetta</h2>
              <p className="text-sm text-mut">Quando avrai analizzato qualche partita, l’ordine si adatterà ai tuoi errori.</p>
            </>
          )}
          <div>
            <Link to={`/impara/${(percorso[0]?.l ?? LEZIONI[0]).id}`} className={classiBottone('primario')}>
              <Play aria-hidden="true" /> Inizia: {(percorso[0]?.l ?? LEZIONI[0]).titolo}
            </Link>
          </div>
        </div>
        <ol className="grid content-start gap-2">
          {(percorso.length ? percorso : conteggi.slice(0, 2)).map(({ l, miei }, i) => (
            <li key={l.id}>
              <Link to={`/impara/${l.id}`} className="flex items-center gap-3 rounded-xl bg-s2 p-3 hover:bg-s3">
                <b className="grid size-7 shrink-0 place-items-center rounded-full bg-s3 text-[13px]">{i + 1}</b>
                <span className="min-w-0 flex-1">
                  <b>{l.titolo}</b>
                  <br />
                  <span className="text-[13px] text-mut">{miei ? `${miei} ${miei === 1 ? 'tuo puzzle' : 'tuoi puzzle'} con questo tema` : `${l.esercizi.length} esercizi`}</span>
                </span>
                <ArrowRight className="size-4 text-mut" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <h2 className="mt-8 mb-3 text-[20px] font-bold">Temi tattici e finali</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {conteggi.map(({ l, miei }) => {
          const fatti = Math.min(l.esercizi.length, progressi?.get(chiaveProgressi(l.id)) ?? 0)
          return (
            <Link key={l.id} to={`/impara/${l.id}`} className="grid grid-cols-[84px_1fr] items-center gap-3.5 rounded-2xl border border-line bg-s1 p-3 shadow-card hover:border-acct/60">
              <div className="pointer-events-none" aria-hidden="true">
                <Scacchiera fen={l.esempio.fen} etichetta={l.titolo} conCoordinate={false} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold">{l.titolo}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-mut">
                  <span>
                    {fatti}/{l.esercizi.length} esercizi
                  </span>
                  {miei > 0 && <span className="rounded-full bg-s2 px-2 py-0.5">{miei} dalle tue partite</span>}
                </div>
                <span className="mt-2 block h-1.5 rounded-full bg-s2">
                  <span className="block h-full rounded-full bg-[var(--acct)]" style={{ width: `${(fatti / l.esercizi.length) * 100}%` }} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      <Card className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen className="size-6 text-acct" aria-hidden="true" />
          <div>
            <h2 className="font-bold">Aperture col Bianco e col Nero</h2>
            <p className="text-sm text-mut">Caro-Kann, Siciliana, Francese, Italiana, Londra e altre: idee, linee commentate e allenamento.</p>
          </div>
        </div>
        <Link to="/aperture" className={classiBottone('normale')}>
          Vai alle aperture <ArrowRight aria-hidden="true" />
        </Link>
      </Card>
    </>
  )
}
