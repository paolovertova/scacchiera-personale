import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarCheck, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { RigaObiettivo } from '../components/piano/RigaObiettivo'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { giornoDi } from '../lib/piano/attivita'
import { NOMI_GIORNI } from '../lib/piano/piano'
import { leggiPiano, pianoDellaSettimana, statoPiano } from '../lib/piano/settimana'
import { useContestoAssistente } from '../store/assistente'

/** Il piano d'allenamento della settimana: obiettivi di ogni giorno, spuntati da soli. */
export default function Piano() {
  // il piano si crea fuori da useLiveQuery (lì il database è in sola lettura)
  useEffect(() => {
    void pianoDellaSettimana()
  }, [])
  const dati = useLiveQuery(async () => {
    const piano = await leggiPiano()
    return piano ? { piano, giorni: await statoPiano(piano) } : null
  }, [])
  const oggi = giornoDi(Date.now())

  useContestoAssistente(
    dati
      ? {
          pagina: 'Piano d’allenamento della settimana',
          fatti: [
            {
              domanda: 'Perché questo piano?',
              testo: `Il piano parte dai punti deboli delle partite analizzate. Obiettivi di oggi: ${dati.giorni.find((g) => g.data === oggi)?.obiettivi.map((o) => o.testo).join('; ') ?? 'nessuno'}.`,
            },
          ],
        }
      : undefined,
  )

  if (!dati) return <p className="py-10 text-center text-mut">Preparo il piano…</p>
  const { giorni } = dati
  const totali = giorni.flatMap((g) => g.obiettivi)
  const fatti = totali.filter((o) => o.fatti >= o.quanti).length
  const completi = giorni.filter((g) => g.completo).length

  return (
    <>
      <IntestazionePagina
        titolo="Piano della settimana"
        sottotitolo="Preparato da Franci sui tuoi punti deboli. Le caselle si spuntano da sole quando fai le cose nell’app."
        azioni={
          <Bottone
            onClick={() => void pianoDellaSettimana(Date.now(), true)}
          >
            <RefreshCw aria-hidden="true" /> Rifai il piano
          </Bottone>
        }
      />
      <Card className="mb-4 grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
            <CalendarCheck className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">
              {fatti} obiettivi su {totali.length}
            </p>
            <p className="text-sm text-mut">
              {completi} {completi === 1 ? 'giorno completato' : 'giorni completati'} su 7
            </p>
          </div>
        </div>
        <span className="block h-2 rounded-full bg-s2" aria-hidden="true">
          <span className="block h-full rounded-full bg-[var(--acc)] transition-[width]" style={{ width: `${(fatti / Math.max(1, totali.length)) * 100}%` }} />
        </span>
      </Card>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {giorni.map((g, i) => {
          const eOggi = g.data === oggi
          const passato = g.data < oggi
          return (
            <Card key={g.data} className={clsx('grid content-start gap-2.5', eOggi && 'border-acct/70', !eOggi && !g.completo && passato && 'opacity-75')}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-bold">
                  {NOMI_GIORNI[i]}
                  {eOggi && <span className="ml-2 rounded-full bg-[var(--acc)] px-2 py-0.5 text-[12px] text-acc-ink">oggi</span>}
                </h2>
                <span className="text-[13px] text-mut">{g.completo ? 'Completato ✓' : new Date(`${g.data}T12:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</span>
              </div>
              <ul className="grid gap-2">
                {g.obiettivi.map((o) => (
                  <RigaObiettivo key={o.id} o={o} attivo={eOggi} />
                ))}
              </ul>
            </Card>
          )
        })}
      </div>
    </>
  )
}
