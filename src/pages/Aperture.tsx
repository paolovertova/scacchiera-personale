import { Chess } from 'chess.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, CalendarCheck, Play, Route } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Scacchiera } from '../components/board/Scacchiera'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { db } from '../db/db'
import { daIdRipasso, deviazioniRepertorio, imparata, mosseVariante } from '../lib/aperture/albero'
import { APERTURE, type Apertura } from '../lib/aperture/dati'
import { numeroMossa, sanItaliano } from '../lib/chess/notazione'

const GRUPPI: Record<'w' | 'b', [string, string[]][]> = {
  w: [
    ['Con 1.e4', ['italiana', 'spagnola']],
    ['Con 1.d4', ['gambettodonna', 'londra']],
  ],
  b: [
    ['Contro 1.e4', ['carokann', 'siciliana', 'francese', 'scandinava']],
    ['Contro 1.d4', ['slava', 'estindiana']],
  ],
}

const fenFinale = (a: Apertura) => {
  const c = new Chess()
  for (const s of mosseVariante(a, 0)) c.move(s)
  return c.fen()
}

export const percorsoApertura = (id: string, variante = 0, extra = '') => `/aperture/${id}?v=${variante}${extra}`

/** Elenco delle aperture col Bianco e col Nero, ripasso del giorno e repertorio dalle mie partite. */
export default function Aperture() {
  const [params, setParams] = useSearchParams()
  const lato = (params.get('lato') === 'w' ? 'w' : 'b') as 'w' | 'b'
  const ripassi = useLiveQuery(() => db.ripassiAperture.toArray(), [])
  const partite = useLiveQuery(() => db.partite.toArray(), [])
  const deviazioni = useMemo(() => (partite ? deviazioniRepertorio(partite) : []), [partite])
  const perId = useMemo(() => new Map((ripassi ?? []).map((r) => [r.id, r])), [ripassi])
  const daRipassare = (ripassi ?? []).filter((r) => r.scadenza <= Date.now()).map((r) => ({ r, x: daIdRipasso(r.id) })).filter((y) => y.x)

  return (
    <>
      <IntestazionePagina
        titolo="Aperture"
        sottotitolo="Le idee, la linea commentata mossa per mossa, poi la giochi tu."
        azioni={
          <Segmentato
            etichetta="Colore"
            valore={lato}
            onCambia={(v) => setParams({ lato: v }, { replace: true })}
            opzioni={[
              { valore: 'w', etichetta: 'Col Bianco' },
              { valore: 'b', etichetta: 'Col Nero' },
            ]}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="grid content-start gap-3">
          <p className="text-[12px] font-semibold tracking-wide text-mut uppercase">Repertorio consigliato</p>
          <h2 className="text-[20px] leading-snug font-bold">{lato === 'w' ? 'Col Bianco: Partita Italiana' : 'Col Nero: Caro-Kann contro 1.e4, Slava contro 1.d4'}</h2>
          <p className="text-sm text-mut">
            {lato === 'w'
              ? 'Sviluppo rapido e piani chiari: è la base ideale per imparare l’attacco. Più avanti puoi aggiungere la Spagnola.'
              : 'Hanno la stessa idea (…c6 e …d5, alfiere fuori prima di …e6): impari un solo schema e lo usi contro entrambe le prime mosse.'}
          </p>
          <Link to={percorsoApertura(lato === 'w' ? 'italiana' : 'carokann')} className={classiBottone('primario')}>
            <Play aria-hidden="true" /> Inizia la lezione
          </Link>
        </Card>
        <Card className="grid content-start gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarCheck className="size-5 text-acct" aria-hidden="true" />
            <h2 className="text-[18px] font-bold">Ripasso di oggi</h2>
          </div>
          {daRipassare.length ? (
            <ul className="grid gap-2">
              {daRipassare.slice(0, 5).map(({ r, x }) => (
                <li key={r.id}>
                  <Link to={percorsoApertura(x!.a.id, x!.v, '&passo=allenati')} className="flex items-center justify-between gap-3 rounded-xl bg-s2 px-3 py-2.5 text-sm hover:bg-s3">
                    <span>
                      <b>{x!.a.name}</b> <span className="text-mut">· {x!.a.vars[x!.v].name}</span>
                    </span>
                    <ArrowRight className="size-4 text-acct" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mut">
              {ripassi?.length ? 'Nessuna variante da ripassare oggi.' : 'Quando completi una variante nell’allenamento, torna qui a intervalli crescenti per non dimenticarla.'}
            </p>
          )}
        </Card>
      </div>

      {GRUPPI[lato].map(([titolo, ids]) => (
        <section key={titolo} className="mt-7">
          <h2 className="mb-3 text-[20px] font-bold">{titolo}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {ids.map((id) => {
              const a = APERTURE.find((x) => x.id === id)!
              const fatte = a.vars.filter((_, v) => imparata(perId.get(`${a.id}:${v}`))).length
              return (
                <Link key={id} to={percorsoApertura(id)} className="grid grid-cols-[88px_1fr] items-center gap-3.5 rounded-2xl border border-line bg-s1 p-3 shadow-card hover:border-acct/60">
                  <div className="pointer-events-none" aria-hidden="true">
                    <Scacchiera fen={fenFinale(a)} orientamento={a.side === 'w' ? 'white' : 'black'} etichetta={a.name} conCoordinate={false} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold">{a.name}</p>
                    <p className="text-[13px] text-mut">
                      {a.start} · {a.pop}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="h-1.5 flex-1 rounded-full bg-s2">
                        <span className="block h-full rounded-full bg-[var(--acct)]" style={{ width: `${(fatte / a.vars.length) * 100}%` }} />
                      </span>
                      <span className="text-[12px] text-mut tabular-nums">
                        {fatte}/{a.vars.length} {a.vars.length === 1 ? 'variante' : 'varianti'}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}

      <section className="mt-8">
        <div className="mb-3 flex items-center gap-2.5">
          <Route className="size-5 text-acct" aria-hidden="true" />
          <h2 className="text-[20px] font-bold">Il tuo repertorio: dove esci dalla teoria</h2>
        </div>
        <Card>
          {deviazioni.length ? (
            <ul className="grid gap-2">
              {deviazioni.slice(0, 8).map((d) => {
                const a = APERTURE.find((x) => x.id === d.aperturaId)!
                const n = d.partite.length
                return (
                  <li key={`${d.aperturaId}${d.semimossa}${d.giocata}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-s2 px-3 py-2.5 text-sm">
                    <span>
                      <b>
                        {a.name}, {a.vars[d.variante].name}
                      </b>
                      <br />
                      <span className="text-mut">
                        Alla mossa {numeroMossa(d.semimossa)} hai giocato <b className="text-ink">{sanItaliano(d.giocata)}</b> invece di{' '}
                        <b className="text-best">{sanItaliano(d.teoria)}</b> · {n} {n === 1 ? 'partita' : 'partite'}
                      </span>
                    </span>
                    <Link to={percorsoApertura(a.id, d.variante, `&passo=linea&mossa=${d.semimossa}`)} className={classiBottone('normale', true)}>
                      Ripassa
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-mut">
              {partite?.some((p) => p.colore)
                ? 'Nelle tue partite non esci dalla teoria delle aperture studiate qui (oppure giochi aperture diverse).'
                : 'Importa le tue partite: qui vedrai dove esci dalla teoria delle aperture che studi.'}
            </p>
          )}
        </Card>
      </section>
    </>
  )
}
