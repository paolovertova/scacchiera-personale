import { ArrowLeft, Gauge, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { caricaMix, comePuzzle, dopoPuzzle, leggiPunteggio, PARTENZE, salvaPunteggio, SCARTI, scegli, usePunteggio, type Scarto } from '../../lib/puzzle/punteggio'
import type { EsercizioConRating } from '../../lib/impara/pacchetti'
import { segnaPuzzle } from '../../lib/piano/attivita'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { Segmentato } from '../ui/Segmentato'
import { Risolutore, type EsitoPuzzle } from './Risolutore'

/** La scheda dei puzzle a punteggio nella pagina Puzzle: scegli da dove partire, poi «Gioca». */
export function SchedaPunteggio({ onGioca }: { onGioca: () => void }) {
  const dati = usePunteggio()
  if (!dati) return null
  const s = dati.s
  return (
    <Card className="mb-4 grid gap-3">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
          <Gauge className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold">Puzzle a punteggio</h2>
          <p className="text-sm text-mut">Puzzle di Lichess: risolvi e il punteggio sale, sbagli e scende. Diventano difficili piano piano.</p>
        </div>
      </div>
      {!s ? (
        <>
          <p className="font-semibold">Da che punteggio vuoi partire?</p>
          <div className="grid grid-cols-4 gap-2">
            {PARTENZE.map((p) => (
              <Bottone key={p} piccolo onClick={() => void salvaPunteggio({ punteggio: p, scarto: 'normale', giocati: 0, risolti: 0, fatti: [] })}>
                {p}
              </Bottone>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <p>
              <span className="font-titolo text-4xl font-extrabold tabular-nums">{s.punteggio}</span>
              <span className="ml-2 text-sm text-mut">
                {s.giocati ? `${s.risolti} risolti su ${s.giocati}` : 'il tuo punteggio'}
              </span>
            </p>
            <button type="button" className="text-sm font-semibold text-acct underline" onClick={() => void salvaPunteggio(null)}>
              Riparti da un altro punteggio
            </button>
          </div>
          <Segmentato<Scarto>
            etichetta="Difficoltà dei puzzle a punteggio"
            valore={s.scarto}
            onCambia={(scarto) => void salvaPunteggio({ ...s, scarto })}
            opzioni={(Object.keys(SCARTI) as Scarto[]).map((k) => ({ valore: k, etichetta: SCARTI[k].nome }))}
          />
          <Bottone variante="primario" onClick={onGioca}>
            <Play aria-hidden="true" /> Gioca
          </Bottone>
        </>
      )}
    </Card>
  )
}

/** Un puzzle dopo l'altro, sempre vicini al punteggio. */
export function SessionePunteggio({ onEsci }: { onEsci: () => void }) {
  const dati = usePunteggio()
  const [tutti, setTutti] = useState<EsercizioConRating[] | null>(null)
  const [corrente, setCorrente] = useState<EsercizioConRating | null>(null)
  const [esito, setEsito] = useState<{ risolto: boolean; prima: number; dopo: number } | null>(null)
  const [n, setN] = useState(0)
  const s = dati?.s

  useEffect(() => {
    void caricaMix().then(setTutti)
  }, [])
  // primo puzzle (e i successivi, quando corrente torna vuoto)
  useEffect(() => {
    if (!tutti?.length || !s || corrente) return
    setCorrente(scegli(tutti, s.punteggio + SCARTI[s.scarto].punti, s.fatti) ?? null)
  }, [tutti, s, corrente])

  async function finito(e: EsitoPuzzle) {
    const attuale = await leggiPunteggio()
    if (!attuale || !corrente) return
    const risolto = e.errori === 0 && !e.soluzioneVista
    const nuovo = dopoPuzzle(attuale, corrente, risolto)
    await salvaPunteggio(nuovo)
    await segnaPuzzle() // conta anche per il piano d'allenamento
    setEsito({ risolto, prima: attuale.punteggio, dopo: nuovo.punteggio })
  }

  if (tutti && !tutti.length)
    return (
      <Card className="mx-auto grid max-w-lg gap-3 py-8 text-center">
        <p>I puzzle di Lichess non sono ancora scaricati. Riprova con la connessione attiva.</p>
        <Bottone onClick={onEsci}>Torna ai puzzle</Bottone>
      </Card>
    )
  if (!s || !corrente) return <Card className="mx-auto max-w-lg py-10 text-center text-mut">Preparo il puzzle…</Card>

  const delta = esito ? esito.dopo - esito.prima : 0
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Bottone piccolo variante="trasparente" onClick={onEsci}>
          <ArrowLeft aria-hidden="true" /> Esci
        </Bottone>
        <p className="text-sm font-medium text-mut" aria-live="polite">
          Punteggio <b className="text-ink tabular-nums">{s.punteggio}</b>
          {esito ? (
            <b role="status" className={`ml-2 tabular-nums ${delta >= 0 ? 'text-best' : 'text-blun'}`}>
              {delta >= 0 ? `+${delta}` : delta}
            </b>
          ) : (
            <> · puzzle da {corrente.rating}</>
          )}
        </p>
      </div>
      <Risolutore
        key={`${corrente.id}:${n}`}
        puzzle={comePuzzle(corrente)}
        ultimaIniziale={corrente.ultima}
        onFinito={(e) => void finito(e)}
        onProssimo={() => {
          setEsito(null)
          setCorrente(null)
          setN(n + 1)
        }}
      />
    </>
  )
}
