import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Clock, Repeat2, Target, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Barre } from '../components/grafici/Barre'
import { GraficoLinea } from '../components/grafici/Linea'
import { classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { StatoVuoto } from '../components/ui/StatoVuoto'
import { db, type Analisi, type Cadenza } from '../db/db'
import { formattaData, NOMI_CADENZA } from '../lib/partite/formato'
import { calcolaStatistiche, frasiOrologio, type Fascia } from '../lib/statistiche/calcola'
import { NOMI_TEMI } from '../lib/spiegazioni/spiega'

type FiltroCadenza = 'tutte' | Cadenza
type Periodo = '30' | '90' | '365' | 'tutto'
const GIORNO = 86_400_000
const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v)}%`)
const virgola = (v: number, cifre = 1) => v.toFixed(cifre).replace('.', ',')

/** Dove perdi punti e come stai migliorando. */
export default function Statistiche() {
  const partite = useLiveQuery(() => db.partite.toArray(), [])
  const analisi = useLiveQuery(async () => new Map((await db.analisi.toArray()).map((a) => [a.partitaId, a] as [string, Analisi])), [])
  // temi per cui esiste almeno un puzzle: solo lì ha senso "Allenati"
  const temiPuzzle = useLiveQuery(async () => new Set((await db.puzzle.toArray()).flatMap((q) => q.temi)), [])
  const [cadenza, setCadenza] = useState<FiltroCadenza>('tutte')
  const [periodo, setPeriodo] = useState<Periodo>('tutto')

  const filtrate = useMemo(() => {
    const da = periodo === 'tutto' ? 0 : Date.now() - Number(periodo) * GIORNO
    return (partite ?? []).filter((p) => (cadenza === 'tutte' || p.cadenza === cadenza) && p.data >= da)
  }, [partite, cadenza, periodo])
  const s = useMemo(() => (analisi ? calcolaStatistiche(filtrate, analisi) : null), [filtrate, analisi])

  const intestazione = <IntestazionePagina titolo="Statistiche" sottotitolo="Dove perdi punti e come stai migliorando." />
  if (!partite || !s) return intestazione
  if (!partite.some((p) => p.colore)) {
    return (
      <>
        {intestazione}
        <StatoVuoto
          titolo="Ancora nessuna statistica"
          testo="Importa le tue partite (e analizzale con Stockfish) per vedere precisione, errori per fase, gestione del tempo e aperture."
          azione={
            <Link to="/partite" className={classiBottone('primario')}>
              Vai alle partite
            </Link>
          }
        />
      </>
    )
  }

  const cadenzeElo = (Object.keys(s.elo) as Cadenza[]).sort((a, b) => (s.elo[b]?.length ?? 0) - (s.elo[a]?.length ?? 0))
  const cadenzaElo = cadenza !== 'tutte' ? cadenza : cadenzeElo[0]
  const serieElo = cadenzaElo ? (s.elo[cadenzaElo] ?? []) : []
  const { vinte, patte, perse } = s.risultati
  const tot = Math.max(1, vinte + patte + perse)
  const punteggio = ((vinte + patte / 2) / tot) * 100
  const frasiTempo = frasiOrologio(s)
  const fasceBarre = (f: Fascia[]) =>
    f.map((x) => ({
      chiave: x.etichetta,
      etichetta: x.etichetta,
      valore: x.tasso,
      testo: x.mosse ? virgola(x.tasso) : '–',
      dettaglio: `${x.errori} errori su ${x.mosse} mosse`,
      colore: 'var(--c-mist)',
    }))

  return (
    <>
      {intestazione}
      <div className="mb-4 flex flex-wrap gap-2">
        <Segmentato<FiltroCadenza>
          etichetta="Cadenza"
          valore={cadenza}
          onCambia={setCadenza}
          opzioni={[{ valore: 'tutte', etichetta: 'Tutte' }, ...(['bullet', 'blitz', 'rapid', 'daily'] as Cadenza[]).map((c) => ({ valore: c, etichetta: NOMI_CADENZA[c] }))]}
        />
        <Segmentato<Periodo>
          etichetta="Periodo"
          valore={periodo}
          onCambia={setPeriodo}
          opzioni={[
            { valore: '30', etichetta: '30 giorni' },
            { valore: '90', etichetta: '3 mesi' },
            { valore: '365', etichetta: 'Un anno' },
            { valore: 'tutto', etichetta: 'Sempre' },
          ]}
        />
      </div>

      {s.partite === 0 ? (
        <Card className="py-10 text-center text-mut">Nessuna partita con questi filtri.</Card>
      ) : (
        <div className="grid gap-4">
          {/* Numeri principali */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tessera titolo="Partite" valore={String(s.partite)} nota={`${s.analizzate} analizzate`} />
            <Tessera titolo="Punteggio" valore={pct(punteggio)} nota={`${vinte} vinte · ${patte} patte · ${perse} perse`} />
            <Tessera titolo="Precisione media" valore={pct(s.precisioneMedia)} nota={s.analizzate ? 'nelle partite analizzate' : 'analizza qualche partita'} />
            <Tessera
              titolo="Col Bianco / col Nero"
              valore={`${pct(s.perColore.w.partite ? s.perColore.w.punteggio : null)} / ${pct(s.perColore.b.partite ? s.perColore.b.punteggio : null)}`}
              nota="punteggio per colore"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="grid content-start gap-3">
              <Titolo icona={<TrendingUp />} testo={`Elo ${cadenzaElo ? NOMI_CADENZA[cadenzaElo].toLowerCase() : ''}`} nota="Partite valutate" />
              {cadenza === 'tutte' && cadenzeElo.length > 1 && <p className="text-[13px] text-mut">Scegli una cadenza qui sopra per vedere le altre.</p>}
              <GraficoLinea
                punti={serieElo.map((x) => ({ x: x.data, y: x.elo, etichetta: formattaData(x.data) }))}
                descrizione="Andamento dell'Elo nel tempo"
              />
            </Card>
            <Card className="grid content-start gap-3">
              <Titolo icona={<Target />} testo="Precisione per partita" nota="Partite analizzate" />
              <GraficoLinea
                punti={s.andamentoPrecisione.map((x) => ({ x: x.data, y: x.precisione, etichetta: formattaData(x.data) }))}
                min={0}
                max={100}
                conPunti
                formattaY={(v) => `${Math.round(v)}%`}
                descrizione="Precisione nelle partite analizzate"
              />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="grid content-start gap-3">
              <Titolo icona={<Target />} testo="Per fase della partita" nota="Precisione ed errori a partita" />
              {s.analizzate ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[12px] text-mut">
                      <th className="py-1 font-medium">Fase</th>
                      <th className="py-1 font-medium">Precisione</th>
                      <th className="py-1 text-right font-medium">Errori a partita</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(['apertura', 'mediogioco', 'finale'] as const).map((f) => {
                      const x = s.perFase[f]
                      return (
                        <tr key={f} className="border-t border-line">
                          <td className="py-2 capitalize">{f}</td>
                          <td className="py-2">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-28 rounded-full bg-s2">
                                <span className="block h-full rounded-full bg-[var(--acct)]" style={{ width: `${x.precisione ?? 0}%` }} />
                              </span>
                              <span className="font-semibold tabular-nums">{pct(x.precisione)}</span>
                            </div>
                          </td>
                          <td className="py-2 text-right font-semibold tabular-nums">{x.partite ? virgola(x.erroriPerPartita) : '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-mut">Analizza qualche partita per vedere precisione ed errori per fase.</p>
              )}
            </Card>

            <Card className="grid content-start gap-3">
              <Titolo icona={<Repeat2 />} testo="Errori ricorrenti" nota="Temi tattici dei tuoi errori" />
              {s.ricorrenti.length ? (
                <ul className="grid gap-2">
                  {s.ricorrenti.slice(0, 6).map((r) => (
                    <li key={r.tema} className="flex items-center justify-between gap-3 rounded-xl bg-s2 px-3 py-2 text-sm">
                      <span>
                        <b>{NOMI_TEMI[r.tema]}</b>{' '}
                        <span className="text-mut">
                          · {r.volte} {r.volte === 1 ? 'volta' : 'volte'} in {r.partite} {r.partite === 1 ? 'partita' : 'partite'}
                        </span>
                      </span>
                      {temiPuzzle?.has(r.tema) && (
                        <Link to={`/puzzle?tema=${r.tema}`} className="inline-flex shrink-0 items-center gap-1 font-semibold text-acct">
                          Allenati <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mut">Nessun tema ricorrente per ora.</p>
              )}
            </Card>
          </div>

          <Card className="grid content-start gap-4">
            <Titolo icona={<Clock />} testo="Errori e orologio" nota="Errori ogni 100 mosse" />
            {s.conOrologio ? (
              <>
                {frasiTempo.length > 0 && (
                  <ul className="grid gap-1 text-sm">
                    {frasiTempo.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-sm font-semibold">Per tempo rimasto</p>
                    <Barre barre={fasceBarre(s.tempoRimasto)} descrizione="Errori ogni 100 mosse per tempo rimasto" />
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-semibold">Per velocità della mossa</p>
                    <Barre barre={fasceBarre(s.velocita)} descrizione="Errori ogni 100 mosse per tempo speso sulla mossa" />
                  </div>
                </div>
                <p className="text-[12px] text-mut">
                  Calcolato su {s.conOrologio} {s.conOrologio === 1 ? 'partita analizzata' : 'partite analizzate'} con l’orologio (le partite giornaliere sono escluse). Tieni il dito su una barra per i numeri.
                </p>
              </>
            ) : (
              <p className="text-sm text-mut">Servono partite analizzate con l’orologio (quelle di Chess.com lo hanno).</p>
            )}
          </Card>

          <Card className="grid content-start gap-3">
            <Titolo icona={<TrendingUp />} testo="Aperture" nota="Le più giocate, con il punteggio" />
            <div className="grid gap-6 lg:grid-cols-2">
              {(['w', 'b'] as const).map((c) => {
                const ap = s.aperture.filter((a) => a.colore === c).slice(0, 6)
                return (
                  <div key={c}>
                    <p className="mb-2 text-sm font-semibold">Col {c === 'w' ? 'Bianco' : 'Nero'}</p>
                    {ap.length ? (
                      <Barre
                        massimo={100}
                        descrizione={`Punteggio per apertura col ${c === 'w' ? 'Bianco' : 'Nero'}`}
                        barre={ap.map((a) => ({
                          chiave: a.nome,
                          etichetta: `${a.nome} (${a.partite})`,
                          valore: a.punteggio,
                          testo: pct(a.punteggio),
                          dettaglio: `${a.partite} partite, punteggio ${Math.round(a.punteggio)}%`,
                        }))}
                      />
                    ) : (
                      <p className="text-sm text-mut">Nessuna partita.</p>
                    )}
                  </div>
                )
              })}
            </div>
            {s.motiviSconfitta.length > 0 && (
              <p className="text-[13px] text-mut">
                Come hai perso: {s.motiviSconfitta.map((m) => `${m.motivo} (${m.volte})`).join(', ')}.
              </p>
            )}
          </Card>
        </div>
      )}
    </>
  )
}

function Tessera({ titolo, valore, nota }: { titolo: string; valore: string; nota: string }) {
  return (
    <Card className="p-4">
      <p className="text-[13px] text-mut">{titolo}</p>
      <p className="font-titolo text-[28px] leading-tight font-bold tabular-nums">{valore}</p>
      <p className="text-[12px] text-mut">{nota}</p>
    </Card>
  )
}

function Titolo({ icona, testo, nota }: { icona: React.ReactNode; testo: string; nota: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-lg bg-s2 text-acct [&>svg]:size-5" aria-hidden="true">
        {icona}
      </span>
      <div>
        <h2 className="leading-tight font-bold">{testo}</h2>
        <p className="text-[12px] text-mut">{nota}</p>
      </div>
    </div>
  )
}
