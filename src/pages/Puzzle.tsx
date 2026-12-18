import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, CalendarCheck, Dumbbell, Play, Puzzle as IconaPuzzle, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Punti } from '../components/puzzle/Punti'
import { Risolutore, type EsitoPuzzle } from '../components/puzzle/Risolutore'
import { SchedaPunteggio, SessionePunteggio } from '../components/puzzle/PuzzlePunteggio'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { StatoVuoto } from '../components/ui/StatoVuoto'
import { db, type Fase, type Puzzle as TPuzzle } from '../db/db'
import { formattaData } from '../lib/partite/formato'
import { creaPuzzleMancanti, registraTentativo } from '../lib/puzzle/archivio'
import { descriviIntervallo } from '../lib/puzzle/sm2'
import { NOMI_LIVELLO, nuovoLivello, ordinaPerLivello, perLivello, type LivelloPuzzle } from '../lib/puzzle/difficolta'
import { NOMI_TEMI, type Tema } from '../lib/spiegazioni/spiega'
import { useImpostazioni } from '../store/impostazioni'

interface Sessione {
  titolo: string
  elenco: TPuzzle[]
  pos: number
  esiti: { id: string; risolto: boolean; giorni: number }[]
  ripasso: Set<string> // puzzle sbagliati riproposti in fondo alla sessione (non contano due volte)
}

type FiltroFase = 'tutte' | Fase

const mescola = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)

/** La sessione resta in memoria se vai a giocare contro Stockfish e poi torni ai puzzle. */
let sessioneSalvata: Sessione | null = null

/** Puzzle creati dai miei errori: sessione del giorno (ripetizione spaziata) e allenamento libero con filtri. */
export default function Puzzle() {
  const perSessione = useImpostazioni((s) => s.puzzlePerSessione)
  const livello = useImpostazioni((s) => s.livelloPuzzle)
  const imposta = useImpostazioni((s) => s.imposta)
  const tutti = useLiveQuery(() => db.puzzle.toArray(), [])
  const [sessione, impostaSessione] = useState<Sessione | null>(() => sessioneSalvata)
  const setSessione = (s: Sessione | null) => {
    sessioneSalvata = s
    impostaSessione(s)
  }
  const [preparo, setPreparo] = useState(true)
  const [aPunteggio, setAPunteggio] = useState(false)
  const [params, setParams] = useSearchParams()
  // Dalle statistiche: /puzzle?tema=forchetta preseleziona il tema
  const [filtroTemi, setFiltroTemi] = useState<string[]>(() => (params.get('tema') ? [params.get('tema')!] : []))
  const [filtroFase, setFiltroFase] = useState<FiltroFase>('tutte')

  // Le partite analizzate prima della Fase 5 non hanno ancora i loro puzzle
  useEffect(() => {
    creaPuzzleMancanti()
      .catch(() => 0)
      .finally(() => setPreparo(false))
  }, [])

  const ora = Date.now()
  const daRipassare = useMemo(() => (tutti ?? []).filter((p) => p.scadenza <= ora).sort((a, b) => a.scadenza - b.scadenza), [tutti, ora])
  const prossimo = useMemo(() => (tutti ?? []).filter((p) => p.scadenza > ora).sort((a, b) => a.scadenza - b.scadenza)[0], [tutti, ora])
  const temiPresenti = useMemo(() => {
    const conta = new Map<string, number>()
    for (const p of tutti ?? []) for (const t of p.temi) conta.set(t, (conta.get(t) ?? 0) + 1)
    return [...conta.entries()].sort((a, b) => b[1] - a[1])
  }, [tutti])
  const filtrati = useMemo(
    () => (tutti ?? []).filter((p) => (filtroFase === 'tutte' || p.fase === filtroFase) && (filtroTemi.length === 0 || filtroTemi.some((t) => p.temi.includes(t)))),
    [tutti, filtroFase, filtroTemi],
  )

  // i puzzle si accorciano secondo la difficoltà scelta (al facile basta la prima mossa)
  function avvia(titolo: string, elenco: TPuzzle[]) {
    if (elenco.length) setSessione({ titolo, elenco: elenco.map((p) => perLivello(p, livello)), pos: 0, esiti: [], ripasso: new Set() })
  }
  const avviaOggi = () => avvia('Sessione di oggi', ordinaPerLivello(daRipassare, livello).slice(0, perSessione))

  // Dalla pagina Oggi: /puzzle?avvia=oggi
  useEffect(() => {
    if (params.get('avvia') === 'oggi' && tutti && !preparo && !sessione) {
      setParams({}, { replace: true })
      avviaOggi()
    }
  })

  if (sessione) return <SessioneInCorso sessione={sessione} setSessione={setSessione} />
  if (aPunteggio)
    return (
      <>
        <IntestazionePagina titolo="Puzzle a punteggio" sottotitolo="Puzzle di Lichess, sempre vicini al tuo livello." />
        <SessionePunteggio onEsci={() => setAPunteggio(false)} />
      </>
    )

  if (tutti === undefined) return <IntestazionePagina titolo="Puzzle" sottotitolo="Esercizi creati dai tuoi errori, con ripasso a intervalli." />

  if (tutti.length === 0) {
    return (
      <>
        <IntestazionePagina titolo="Puzzle" sottotitolo="Esercizi creati dai tuoi errori, con ripasso a intervalli." />
        <div className="mb-4">
          <Punti />
        </div>
        <SchedaPunteggio onGioca={() => setAPunteggio(true)} />
        <StatoVuoto
          titolo={preparo ? 'Preparo i puzzle…' : 'Ancora nessun puzzle'}
          testo="Analizza le tue partite: ogni errore, errore grave e occasione persa diventa un puzzle da risolvere. Serve sapere con che colore giocavi."
          azione={
            <Link to="/partite" className={classiBottone('primario')}>
              Vai alle partite
            </Link>
          }
        />
      </>
    )
  }

  const risoltiPrimo = tutti.reduce((n, p) => n + (p.risolti ?? 0), 0)
  const tentativi = tutti.reduce((n, p) => n + (p.tentativi ?? 0), 0)
  const imparati = tutti.filter((p) => p.ripetizioni >= 3).length

  return (
    <>
      <IntestazionePagina titolo="Puzzle" sottotitolo="Esercizi creati dai tuoi errori, con ripasso a intervalli." />
      <div className="mb-4">
        <Punti />
      </div>
      <SchedaPunteggio onGioca={() => setAPunteggio(true)} />
      <Card className="mb-4 grid gap-3 sm:flex sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">Difficoltà</h2>
          <p className="text-sm text-mut">{livello === 1 ? 'Basta trovare la prima mossa giusta, e prima i puzzle più semplici.' : livello === 2 ? 'Fino a due mosse giuste di fila.' : 'Tutta la soluzione, e prima i puzzle più duri.'}</p>
        </div>
        <Segmentato<'1' | '2' | '3'>
          etichetta="Difficoltà dei puzzle"
          valore={String(livello) as '1' | '2' | '3'}
          onCambia={(v) => imposta('livelloPuzzle', Number(v) as LivelloPuzzle)}
          opzioni={([1, 2, 3] as const).map((l) => ({ valore: String(l) as '1' | '2' | '3', etichetta: NOMI_LIVELLO[l] }))}
        />
      </Card>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card className="grid content-start gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
              <CalendarCheck className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[20px] font-bold">Sessione di oggi</h2>
              <p className="text-sm text-mut">
                {daRipassare.length
                  ? `${Math.min(daRipassare.length, perSessione)} puzzle da ripassare${daRipassare.length > perSessione ? ` (altri ${daRipassare.length - perSessione} in attesa)` : ''}`
                  : 'Hai finito il ripasso di oggi.'}
              </p>
            </div>
          </div>
          {daRipassare.length ? (
            <Bottone variante="primario" onClick={avviaOggi}>
              <Play aria-hidden="true" /> Inizia la sessione
            </Bottone>
          ) : (
            prossimo && <p className="text-sm text-mut">Prossimo ripasso: {formattaData(prossimo.scadenza, true)}. Intanto puoi allenarti liberamente.</p>
          )}
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ['Puzzle', tutti.length],
              ['Al primo colpo', tentativi ? `${Math.round((risoltiPrimo / tentativi) * 100)}%` : '–'],
              ['Imparati', imparati],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-s2 p-2.5">
                <dd className="font-titolo text-[22px] font-bold tabular-nums">{v}</dd>
                <dt className="text-[12px] text-mut">{k}</dt>
              </div>
            ))}
          </dl>
          <p className="text-[13px] text-mut">
            Un puzzle risolto al primo colpo torna dopo 1 giorno, poi dopo 6, poi sempre più avanti. Se sbagli, torna domani.
          </p>
        </Card>

        <Card className="grid content-start gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-s2 text-acct">
              <Dumbbell className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[20px] font-bold">Allenamento libero</h2>
              <p className="text-sm text-mut">Scegli fase e temi.</p>
            </div>
          </div>
          <Segmentato<FiltroFase>
            etichetta="Fase della partita"
            valore={filtroFase}
            onCambia={setFiltroFase}
            opzioni={[
              { valore: 'tutte', etichetta: 'Tutte' },
              { valore: 'apertura', etichetta: 'Apertura' },
              { valore: 'mediogioco', etichetta: 'Mediogioco' },
              { valore: 'finale', etichetta: 'Finale' },
            ]}
          />
          {temiPresenti.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Temi">
              {temiPresenti.map(([t, n]) => {
                const attivo = filtroTemi.includes(t)
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={attivo}
                    onClick={() => setFiltroTemi(attivo ? filtroTemi.filter((x) => x !== t) : [...filtroTemi, t])}
                    className={clsx(
                      'min-h-9 rounded-full border px-3 text-[13px] font-medium transition-colors',
                      attivo ? 'border-acct bg-acct/15 text-ink' : 'border-line bg-s2 text-mut hover:text-ink',
                    )}
                  >
                    {NOMI_TEMI[t as Tema] ?? t} <span className="tabular-nums opacity-70">{n}</span>
                  </button>
                )
              })}
            </div>
          )}
          <Bottone onClick={() => avvia('Allenamento libero', ordinaPerLivello(mescola(filtrati), livello).slice(0, perSessione))} disabled={!filtrati.length}>
            <IconaPuzzle aria-hidden="true" /> Allenati ({Math.min(filtrati.length, perSessione)} di {filtrati.length})
          </Bottone>
        </Card>
      </div>
    </>
  )
}

/** Dopo un puzzle: com'era? Facile alza la difficoltà dei prossimi, difficile la abbassa. */
function ComEra() {
  const livello = useImpostazioni((s) => s.livelloPuzzle)
  const imposta = useImpostazioni((s) => s.imposta)
  const [detto, setDetto] = useState<string | null>(null)
  const scegli = (com: 'facile' | 'giusto' | 'difficile') => {
    const nuovo = nuovoLivello(livello, com)
    imposta('livelloPuzzle', nuovo)
    setDetto(nuovo === livello ? `Resto a ${NOMI_LIVELLO[nuovo].toLowerCase()}.` : `Dal prossimo puzzle: ${NOMI_LIVELLO[nuovo].toLowerCase()}.`)
  }
  return (
    <Card className="mx-auto mt-3 grid max-w-lg gap-2 text-center">
      <p className="font-semibold">Com’era questo puzzle?</p>
      {detto ? (
        <p className="text-sm text-mut" role="status">
          {detto}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {(['facile', 'giusto', 'difficile'] as const).map((c) => (
            <Bottone key={c} piccolo onClick={() => scegli(c)}>
              {c === 'facile' ? 'Facile' : c === 'giusto' ? 'Giusto' : 'Difficile'}
            </Bottone>
          ))}
        </div>
      )}
      <p className="text-[13px] text-mut">Difficoltà attuale: {NOMI_LIVELLO[livello].toLowerCase()}</p>
    </Card>
  )
}

function SessioneInCorso({ sessione, setSessione }: { sessione: Sessione; setSessione: (s: Sessione | null) => void }) {
  const corrente = sessione.elenco[sessione.pos]
  const [ultimo, setUltimo] = useState<{ risolto: boolean; giorni: number } | null>(null)

  async function finito(e: EsitoPuzzle) {
    const risolto = !e.soluzioneVista && e.errori === 0
    // un puzzle riproposto in fondo alla sessione non cambia di nuovo il ripasso
    if (sessione.ripasso.has(corrente.id) && sessione.elenco.indexOf(corrente) !== sessione.pos) return setUltimo({ risolto, giorni: 0 })
    const giorni = await registraTentativo(corrente.id, e)
    setUltimo({ risolto, giorni })
    setSessione({ ...sessione, esiti: [...sessione.esiti, { id: corrente.id, risolto, giorni }] })
  }

  function prossimo() {
    const sbagliato = ultimo && !ultimo.risolto && !sessione.ripasso.has(corrente.id)
    const elenco = sbagliato ? [...sessione.elenco, corrente] : sessione.elenco
    const ripasso = new Set(sessione.ripasso)
    if (sbagliato) ripasso.add(corrente.id)
    setUltimo(null)
    setSessione({ ...sessione, elenco, ripasso, pos: sessione.pos + 1 })
  }

  if (!corrente) {
    const risolti = sessione.esiti.filter((e) => e.risolto).length
    return (
      <>
        <IntestazionePagina titolo={sessione.titolo} sottotitolo="Sessione completata." />
        <Card className="mx-auto grid max-w-lg justify-items-center gap-3 py-10 text-center">
          <Trophy className="size-12 text-acct" aria-hidden="true" />
          <h2 className="text-[22px] font-bold">
            Risolti al primo colpo: {risolti} su {sessione.esiti.length}
          </h2>
          <p className="text-sm text-mut">
            {risolti === sessione.esiti.length ? 'Sessione perfetta!' : 'I puzzle sbagliati torneranno domani: è così che si impara.'}
          </p>
          <div className="w-full text-left">
            <Punti />
          </div>
          <Bottone variante="primario" onClick={() => setSessione(null)}>
            Torna ai puzzle
          </Bottone>
        </Card>
      </>
    )
  }

  // puzzle di fila risolti al primo colpo in questa sessione (per il bonus)
  let serieAttuale = 0
  for (let i = sessione.esiti.length - 1; i >= 0 && sessione.esiti[i].risolto; i--) serieAttuale++
  const totale = new Set(sessione.elenco.map((p) => p.id)).size
  const numero = Math.min(sessione.pos + 1, sessione.elenco.length)
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Bottone piccolo variante="trasparente" onClick={() => setSessione(null)}>
          <ArrowLeft aria-hidden="true" /> Esci
        </Bottone>
        <Punti compatto />
        <p className="text-sm font-medium text-mut" aria-live="polite">
          {sessione.titolo} · {sessione.ripasso.has(corrente.id) && sessione.elenco.indexOf(corrente) !== sessione.pos ? 'di nuovo' : `${numero} di ${totale}`}
        </p>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-s2" aria-hidden="true">
          <div className="h-full rounded-full bg-acct transition-all" style={{ width: `${(sessione.pos / sessione.elenco.length) * 100}%` }} />
        </div>
      </div>
      <Risolutore
        key={`${corrente.id}:${sessione.pos}`}
        puzzle={corrente}
        serie={serieAttuale}
        onFinito={finito}
        onProssimo={prossimo}
        onGioca={prossimo}
        testoProssimo={sessione.pos + 1 >= sessione.elenco.length && !(ultimo && !ultimo.risolto && !sessione.ripasso.has(corrente.id)) ? 'Fine' : 'Prossimo'}
      />
      {ultimo && ultimo.giorni > 0 && <p className="mt-3 text-center text-[13px] text-mut">Questo puzzle tornerà {descriviIntervallo(ultimo.giorni)}.</p>}
      {ultimo && <ComEra />}
    </>
  )
}
