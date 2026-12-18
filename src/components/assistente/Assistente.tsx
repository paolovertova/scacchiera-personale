import clsx from 'clsx'
import { SendHorizontal, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import { stopVoce, voceDisponibile } from '../../lib/assistente/voce'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { domandePronte } from '../../lib/assistente/contesto'
import { PRESENTAZIONE } from '../../lib/assistente/rispondi'
import { useAssistente } from '../../store/assistente'
import { useImpostazioni } from '../../store/impostazioni'
import { GraficoFranci } from './GraficoFranci'
import { Robot } from './Robot'

/** Il robottino allenatore: un pulsante sempre presente, un fumetto quando parla, la chat quando lo apri. */
export function Assistente() {
  const { aperto, apri, messaggi, fumetto, chiudiFumetto, pensa, chiedi, contesto, svuota } = useAssistente()
  const { allenatore, chiaveGemini, allenatoreVoce, imposta } = useImpostazioni()
  const [testo, setTesto] = useState('')
  const fine = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fine.current?.scrollIntoView({ block: 'end' })
  }, [messaggi.length, aperto, pensa])

  useEffect(() => {
    if (!aperto) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && apri(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [aperto, apri])

  if (!allenatore) return null
  const domande = domandePronte(contesto)

  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 lg:right-5 lg:bottom-5">
      {aperto && (
        <section
          aria-label="Franci, l’allenatore"
          className="pointer-events-auto flex max-h-[min(560px,calc(100dvh-170px))] w-[min(380px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-line bg-s1 shadow-card lg:max-h-[min(600px,calc(100dvh-110px))]"
        >
          <header className="flex items-center gap-2.5 border-b border-line px-3.5 py-2.5">
            <Robot dimensione={34} pensa={pensa} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">Franci</p>
              <p className="truncate text-[12px] text-mut">{contesto ? `Sto guardando: ${contesto.pagina}` : 'Il tuo allenatore'}</p>
            </div>
            {voceDisponibile() && (
              <button
                type="button"
                onClick={() => {
                  if (allenatoreVoce) stopVoce()
                  imposta('allenatoreVoce', !allenatoreVoce)
                }}
                className="grid size-9 place-items-center rounded-lg text-mut hover:bg-s2"
                aria-label={allenatoreVoce ? 'Franci non parla a voce alta' : 'Franci parla a voce alta'}
                aria-pressed={allenatoreVoce}
              >
                {allenatoreVoce ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
              </button>
            )}
            {messaggi.length > 0 && (
              <button type="button" onClick={svuota} className="grid size-9 place-items-center rounded-lg text-mut hover:bg-s2" aria-label="Cancella la conversazione">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => apri(false)} className="grid size-9 place-items-center rounded-lg text-mut hover:bg-s2" aria-label="Chiudi">
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="grid flex-1 content-start gap-2 overflow-y-auto px-3.5 py-3" aria-live="polite">
            {messaggi.length === 0 && (
              <Nuvola da="alfio">
                {PRESENTAZIONE}
                {chiaveGemini ? ', oppure scrivimi quello che vuoi.' : '.'}
              </Nuvola>
            )}
            {messaggi.map((m, i) => (
              <Nuvola key={i} da={m.da} largo={!!m.grafici?.length}>
                {m.testo}
                {m.grafici?.map((g) => (
                  <GraficoFranci key={g} id={g} />
                ))}
              </Nuvola>
            ))}
            {pensa && (
              <Nuvola da="alfio">
                <span className="inline-flex gap-1" aria-label="Sto pensando">
                  <i className="punto-pensa" />
                  <i className="punto-pensa [animation-delay:.15s]" />
                  <i className="punto-pensa [animation-delay:.3s]" />
                </span>
              </Nuvola>
            )}
            <div ref={fine} />
          </div>
          <div className="flex gap-1.5 overflow-x-auto border-t border-line px-3 py-2 [scrollbar-width:none]">
            {domande.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={pensa}
                onClick={() => void chiedi({ id: d.id, testo: d.testo })}
                className="shrink-0 rounded-full border border-line bg-s2 px-3 py-1.5 text-[13px] font-medium whitespace-nowrap hover:bg-s3 disabled:opacity-50"
              >
                {d.testo}
              </button>
            ))}
          </div>
          {chiaveGemini ? (
            <form
              className="flex gap-2 border-t border-line p-2.5"
              onSubmit={(e) => {
                e.preventDefault()
                if (!testo.trim()) return
                void chiedi({ testo: testo.trim() })
                setTesto('')
              }}
            >
              <input
                value={testo}
                onChange={(e) => setTesto(e.target.value)}
                placeholder="Chiedi a Franci…"
                aria-label="Domanda per Franci"
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-line bg-s2 px-3"
              />
              <button type="submit" disabled={pensa || !testo.trim()} className="grid size-10 place-items-center rounded-xl bg-acc text-acc-ink disabled:opacity-45" aria-label="Invia">
                <SendHorizontal className="size-[18px]" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <p className="border-t border-line px-3.5 py-2 text-[12px] text-mut">
              Vuoi scrivermi domande libere?{' '}
              <Link to="/impostazioni#allenatore" onClick={() => apri(false)} className="font-semibold text-acct">
                Aggiungi la chiave gratuita di Gemini
              </Link>
            </p>
          )}
        </section>
      )}
      {!aperto && fumetto && (
        <div className="fumetto-alfio pointer-events-auto relative max-w-[min(320px,calc(100vw-90px))] rounded-2xl border border-line bg-s1 py-2.5 pr-8 pl-3.5 text-[14px] shadow-card" role="status">
          <button type="button" className="text-left" onClick={() => apri(true)}>
            {fumetto}
          </button>
          <button type="button" onClick={chiudiFumetto} className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-md text-mut hover:bg-s2" aria-label="Chiudi il fumetto">
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => apri()}
        aria-expanded={aperto}
        aria-label={aperto ? 'Chiudi Franci' : 'Chiedi a Franci, il tuo allenatore'}
        className={clsx('pointer-events-auto grid size-14 place-items-center rounded-full border border-line bg-s1 shadow-card transition-transform active:scale-95', fumetto && !aperto && 'robot-salta')}
      >
        <Robot dimensione={42} parla={!!fumetto && !aperto} pensa={pensa} />
      </button>
    </div>
  )
}

function Nuvola({ da, children, largo = false }: { da: 'io' | 'alfio'; children: React.ReactNode; largo?: boolean }) {
  return (
    <div
      className={clsx(
        'max-w-[88%] rounded-2xl px-3 py-2 text-[14px] leading-snug whitespace-pre-line',
        da === 'io' ? 'justify-self-end rounded-br-md bg-acc text-acc-ink' : 'justify-self-start rounded-bl-md bg-s2',
        largo && 'w-full max-w-full',
      )}
    >
      {children}
    </div>
  )
}
