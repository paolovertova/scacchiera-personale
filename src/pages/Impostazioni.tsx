import clsx from 'clsx'
import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Pezzo } from '../components/board/Pezzo'
import { PannelloAllenatore } from '../components/assistente/PannelloAllenatore'
import { PannelloBackup } from '../components/cloud/PannelloBackup'
import { PannelloCloud } from '../components/cloud/PannelloCloud'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Interruttore } from '../components/ui/Interruttore'
import { Segmentato } from '../components/ui/Segmentato'
import { useLocation, useNavigate } from 'react-router'
import { useEffect } from 'react'
import { suona } from '../lib/audio/suoni'
import { useSincronizzazione } from '../store/sincronizzazione'
import { limita, useImpostazioni, type SetPezzi, type TemaScacchiera } from '../store/impostazioni'

const TEMI_SCACCHIERA: { valore: TemaScacchiera; nome: string }[] = [
  { valore: 'legno', nome: 'Legno' },
  { valore: 'ghiaccio', nome: 'Ghiaccio' },
  { valore: 'torneo', nome: 'Torneo' },
  { valore: 'ardesia', nome: 'Ardesia' },
]
const SET_PEZZI: { valore: SetPezzi; nome: string }[] = [
  { valore: 'cburnett', nome: 'Classici' },
  { valore: 'merida', nome: 'Merida' },
  { valore: 'chessnut', nome: 'Chessnut' },
]

export default function Impostazioni() {
  const s = useImpostazioni()
  const sync = useSincronizzazione()
  const navigate = useNavigate()
  const { hash } = useLocation()
  // da «Aggiungi la chiave di Gemini»: porto la sezione in vista
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    return () => clearTimeout(t)
  }, [hash])

  return (
    <>
      <IntestazionePagina titolo="Impostazioni" sottotitolo="Senza cloud tutto resta su questo dispositivo." />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Sezione titolo="Aspetto">
          <Riga etichetta="Tema">
            <Segmentato
              etichetta="Tema"
              valore={s.tema}
              onCambia={(v) => s.imposta('tema', v)}
              opzioni={[
                { valore: 'scuro', etichetta: 'Scuro' },
                { valore: 'chiaro', etichetta: 'Chiaro' },
                { valore: 'sistema', etichetta: 'Automatico' },
              ]}
            />
          </Riga>
          <div className="py-2">
            <p className="mb-2 font-medium">Scacchiera</p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Tema della scacchiera">
              {TEMI_SCACCHIERA.map((t) => (
                <Tessera key={t.valore} scelta={s.scacchiera === t.valore} onClick={() => s.imposta('scacchiera', t.valore)} nome={t.nome}>
                  <span className={clsx('anteprima-tema block aspect-square w-full rounded-lg', `tema-${t.valore}`)} />
                </Tessera>
              ))}
            </div>
          </div>
          <div className="py-2">
            <p className="mb-2 font-medium">Pezzi</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Set di pezzi">
              {SET_PEZZI.map((p) => (
                <Tessera key={p.valore} scelta={s.pezzi === p.valore} onClick={() => s.imposta('pezzi', p.valore)} nome={p.nome}>
                  <span className={clsx('flex justify-center rounded-lg py-1', `tema-${s.scacchiera}`)} style={{ background: 'var(--sql)' }}>
                    <Pezzo set={p.valore} pezzo="N" dimensione={40} />
                    <Pezzo set={p.valore} pezzo="Q" colore="black" dimensione={40} />
                  </span>
                </Tessera>
              ))}
            </div>
          </div>
          <Interruttore etichetta="Coordinate" descrizione="Lettere e numeri sul bordo" attivo={s.coordinate} onCambia={(v) => s.imposta('coordinate', v)} />
          <Interruttore etichetta="Animazioni" descrizione="Pezzi che scivolano sulla scacchiera" attivo={s.animazioni} onCambia={(v) => s.imposta('animazioni', v)} />
          <Interruttore
            etichetta="Suoni"
            descrizione="Mosse, catture, risposte giuste e sbagliate"
            attivo={s.suoni}
            onCambia={(v) => {
              s.imposta('suoni', v)
              if (v) setTimeout(() => suona('mossa'), 0)
            }}
          />
        </Sezione>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Sezione titolo="Profili di gioco">
            <Campo id="nome" etichetta="Il tuo nome" valore={s.nome} onCambia={(v) => s.imposta('nome', v)} aiuto="Lo uso per salutarti nella pagina Oggi." />
            <Campo
              id="cc"
              etichetta="Username Chess.com"
              valore={s.usernameChessCom}
              onCambia={(v) => s.imposta('usernameChessCom', v.trim())}
              aiuto="Serve per scaricare le partite e capire con che colore giocavi."
            />
            <Campo id="li" etichetta="Username Lichess (facoltativo)" valore={s.usernameLichess} onCambia={(v) => s.imposta('usernameLichess', v.trim())} />
            <div className="py-2.5">
              <p className="font-medium">Storico di Chess.com</p>
              <p className="mb-2 text-[13px] text-mut">Scarica anche le partite più vecchie. Quelle già importate non vengono duplicate.</p>
              <Bottone
                piccolo
                disabled={!s.usernameChessCom || sync.inCorso}
                onClick={() => {
                  sync.scaricaTutto(s.usernameChessCom)
                  navigate('/partite')
                }}
              >
                {sync.inCorso ? 'Sincronizzazione in corso…' : 'Scarica tutto lo storico'}
              </Bottone>
            </div>
          </Sezione>

          <Sezione titolo="Analisi e allenamento">
            <Cursore
              id="prof"
              etichetta="Profondità di analisi"
              valore={s.profondita}
              min={12}
              max={20}
              testo={(v) => `${v} semimosse${v <= 14 ? ' · più veloce' : v >= 17 ? ' · più precisa' : ''}`}
              onCambia={(v) => s.imposta('profondita', limita(v, 12, 20))}
            />
            <Cursore
              id="pps"
              etichetta="Puzzle per sessione"
              valore={s.puzzlePerSessione}
              min={5}
              max={30}
              passo={5}
              testo={(v) => `${v} puzzle`}
              onCambia={(v) => s.imposta('puzzlePerSessione', limita(v, 5, 30))}
            />
            <Interruttore
              etichetta="Analizza da sola le partite nuove"
              descrizione="All’apertura scarica le partite nuove da Chess.com e le analizza in sottofondo"
              attivo={s.analisiAutomatica}
              onCambia={(v) => s.imposta('analisiAutomatica', v)}
            />
            <Interruttore
              etichetta="Solo partite valutate"
              descrizione="Ignora le partite amichevoli nelle statistiche"
              attivo={s.soloValutate}
              onCambia={(v) => s.imposta('soloValutate', v)}
            />
          </Sezione>

          <Sezione titolo="Allenatore" id="allenatore">
            <PannelloAllenatore />
          </Sezione>

          <Sezione titolo="Cloud e sincronizzazione">
            <PannelloCloud />
          </Sezione>

          <Sezione titolo="Dati">
            <PannelloBackup />
            <div className="py-2.5">
              <Bottone piccolo onClick={() => s.ripristina()}>
                <RotateCcw aria-hidden="true" /> Ripristina le impostazioni
              </Bottone>
            </div>
          </Sezione>

          <p className="px-1 text-xs text-mut">
            Foto del gattino Franci: «Closeup of Orange Kitten», da{' '}
            <a className="underline" href="https://commons.wikimedia.org/wiki/File:Closeup_of_Orange_Kitten.jpg" target="_blank" rel="noreferrer">Wikimedia Commons</a>, pubblico dominio (CC0).
          </p>
        </div>
      </div>
    </>
  )
}

function Sezione({ titolo, children, id }: { titolo: string; children: ReactNode; id?: string }) {
  return (
    <Card id={id} className="scroll-mt-20">
      <h2 className="mb-2 text-[17px] font-bold">{titolo}</h2>
      <div className="divide-y divide-line">{children}</div>
    </Card>
  )
}

function Riga({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
      <span className="font-medium">{etichetta}</span>
      {children}
    </div>
  )
}

function Tessera({ scelta, onClick, nome, children }: { scelta: boolean; onClick: () => void; nome: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={scelta}
      onClick={onClick}
      className={clsx(
        'grid gap-1.5 rounded-xl border-2 p-1.5 text-[13px] font-medium transition-colors',
        scelta ? 'border-acct text-ink' : 'border-transparent text-mut hover:bg-s2',
      )}
    >
      {children}
      {nome}
    </button>
  )
}

function Campo({ id, etichetta, valore, onCambia, aiuto }: { id: string; etichetta: string; valore: string; onCambia: (v: string) => void; aiuto?: string }) {
  return (
    <div className="py-2.5">
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {etichetta}
      </label>
      <input
        id={id}
        value={valore}
        onChange={(e) => onCambia(e.target.value)}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className="min-h-11 w-full rounded-xl border border-line bg-s2 px-3"
      />
      {aiuto && <p className="mt-1.5 text-[13px] text-mut">{aiuto}</p>}
    </div>
  )
}

function Cursore({
  id,
  etichetta,
  valore,
  min,
  max,
  passo = 1,
  testo,
  onCambia,
}: {
  id: string
  etichetta: string
  valore: number
  min: number
  max: number
  passo?: number
  testo: (v: number) => string
  onCambia: (v: number) => void
}) {
  return (
    <div className="py-2.5">
      <div className="mb-1.5 flex justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {etichetta}
        </label>
        <span className="text-sm text-mut tabular-nums">{testo(valore)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valore}
        onChange={(e) => onCambia(Number(e.target.value))}
        className="w-full accent-[var(--acc)]"
      />
    </div>
  )
}
