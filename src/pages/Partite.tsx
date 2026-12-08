import { useLiveQuery } from 'dexie-react-hooks'
import { FileText, RefreshCw, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { create } from 'zustand'
import { PannelloImport } from '../components/partite/PannelloImport'
import { RigaPartita } from '../components/partite/RigaPartita'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { StatoVuoto } from '../components/ui/StatoVuoto'
import { db } from '../db/db'
import { leggiStatoSync } from '../lib/import/chesscom'
import { filtraPartite, FILTRI_VUOTI, riepilogo, type Filtri } from '../lib/partite/filtri'
import type { StatoSync } from '../lib/import/chesscom'
import { tempoFa } from '../lib/partite/formato'
import { useImpostazioni } from '../store/impostazioni'
import { useSincronizzazione } from '../store/sincronizzazione'
import { useCodaAnalisi } from '../store/codaAnalisi'
import { AvanzamentoAnalisi } from '../components/partite/AvanzamentoAnalisi'

// I filtri restano impostati quando si apre una partita e si torna alla lista
const useFiltri = create<{ filtri: Filtri; mostrate: number; set: (f: Partial<Filtri>) => void; altre: () => void }>()((set) => ({
  filtri: FILTRI_VUOTI,
  mostrate: 50,
  set: (f) => set((s) => ({ filtri: { ...s.filtri, ...f }, mostrate: 50 })),
  altre: () => set((s) => ({ mostrate: s.mostrate + 50 })),
}))

const UN_ORA = 3600_000

export default function Partite() {
  const username = useImpostazioni((s) => s.usernameChessCom)
  const soloValutate = useImpostazioni((s) => s.soloValutate)
  const sync = useSincronizzazione()
  const { filtri, mostrate, set, altre } = useFiltri()
  const [importOn, setImportOn] = useState(false)
  const coda = useCodaAnalisi((s) => s.coda)
  const aggiungiAnalisi = useCodaAnalisi((s) => s.aggiungi)

  const partite = useLiveQuery(() => db.partite.toArray(), [])
  // null = mai sincronizzato; undefined = sto ancora leggendo
  const statoSync = useLiveQuery(async () => (username ? ((await leggiStatoSync(username)) ?? null) : null), [username, sync.inCorso])

  const filtrate = useMemo(() => filtraPartite(partite ?? [], { ...filtri, soloValutate: filtri.soloValutate || soloValutate }), [partite, filtri, soloValutate])
  const conteggi = useMemo(() => riepilogo(filtrate), [filtrate])
  const filtriAttivi = filtri.testo !== '' || filtri.cadenza !== 'tutte' || filtri.risultato !== 'tutti' || filtri.colore !== 'tutti'

  // Sincronizzazione automatica, al massimo una volta l'ora, solo dopo la prima fatta a mano
  const avviata = useRef(false)
  useEffect(() => {
    if (avviata.current || !username || !statoSync?.ultimaSync) return
    avviata.current = true
    if (Date.now() - statoSync.ultimaSync > UN_ORA) sync.avvia(username, 3, true)
  }, [username, statoSync, sync])

  if (partite === undefined || statoSync === undefined) return <p className="py-10 text-center text-mut">Caricamento…</p>

  const daAnalizzare = filtrate.filter((p) => !p.analizzata && !coda.includes(p.id))
  const azioni = (
    <>
      {daAnalizzare.length > 0 && (
        <SceltaBlocco
          totale={daAnalizzare.length}
          onScegli={(n) =>
            aggiungiAnalisi(
              [...daAnalizzare]
                .sort((a, b) => (b.data ?? 0) - (a.data ?? 0))
                .slice(0, n)
                .map((p) => p.id),
            )
          }
        />
      )}
      <Bottone onClick={() => setImportOn(true)}>
        <FileText aria-hidden="true" /> Importa PGN
      </Bottone>
      {username && statoSync && (
        <Bottone variante="primario" onClick={() => sync.avvia(username)} disabled={sync.inCorso}>
          <RefreshCw className={sync.inCorso ? 'animate-spin' : ''} aria-hidden="true" />
          {sync.inCorso ? 'Sincronizzo…' : 'Sincronizza'}
        </Bottone>
      )}
    </>
  )

  return (
    <>
      <IntestazionePagina
        titolo="Partite"
        sottotitolo={
          partite.length === 0
            ? 'Le tue partite, analizzate una volta sola.'
            : `${partite.length} ${partite.length === 1 ? 'partita' : 'partite'}${statoSync?.ultimaSync ? ` · aggiornate ${tempoFa(statoSync.ultimaSync)}` : ''}`
        }
        azioni={azioni}
      />

      <AvvisiSync />
      <ControlloChessCom username={username} stato={statoSync} errore={sync.erroreAutomatico} />
      <AvanzamentoAnalisi />

      {!username ? (
        <StatoVuoto
          titolo="Manca lo username di Chess.com"
          testo="Inseriscilo nelle impostazioni per scaricare le tue partite, oppure importa un PGN."
          azione={
            <>
              <Link to="/impostazioni" className={classiBottone('primario')}>Vai alle impostazioni</Link>
              <Bottone onClick={() => setImportOn(true)}>Importa PGN</Bottone>
            </>
          }
        />
      ) : !statoSync && !sync.inCorso ? (
        <PrimaSincronizzazione username={username} onAvvia={(mesi) => sync.avvia(username, mesi)} />
      ) : null}

      {partite.length > 0 && (
        <>
          <div className="mb-4 grid gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-mut" aria-hidden="true" />
              <input
                type="search"
                value={filtri.testo}
                onChange={(e) => set({ testo: e.target.value })}
                placeholder="Cerca avversario o apertura"
                aria-label="Cerca avversario o apertura"
                className="min-h-11 w-full rounded-xl border border-line bg-s1 pr-3 pl-10"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmentato
                etichetta="Cadenza"
                valore={filtri.cadenza}
                onCambia={(cadenza) => set({ cadenza })}
                opzioni={[
                  { valore: 'tutte', etichetta: 'Tutte' },
                  { valore: 'bullet', etichetta: 'Bullet' },
                  { valore: 'blitz', etichetta: 'Blitz' },
                  { valore: 'rapid', etichetta: 'Rapid' },
                  { valore: 'daily', etichetta: 'Giorn.' },
                ]}
              />
              <Segmentato
                etichetta="Risultato"
                valore={filtri.risultato}
                onCambia={(risultato) => set({ risultato })}
                opzioni={[
                  { valore: 'tutti', etichetta: 'Tutti' },
                  { valore: 'vinta', etichetta: 'Vinte' },
                  { valore: 'persa', etichetta: 'Perse' },
                  { valore: 'patta', etichetta: 'Patte' },
                ]}
              />
              <Segmentato
                etichetta="Colore"
                valore={filtri.colore}
                onCambia={(colore) => set({ colore })}
                opzioni={[
                  { valore: 'tutti', etichetta: 'Entrambi' },
                  { valore: 'w', etichetta: 'Bianco' },
                  { valore: 'b', etichetta: 'Nero' },
                ]}
              />
              {filtriAttivi && (
                <Bottone variante="trasparente" piccolo onClick={() => set(FILTRI_VUOTI)}>
                  <X aria-hidden="true" /> Azzera
                </Bottone>
              )}
            </div>
            <p className="text-[13px] text-mut" aria-live="polite">
              {filtrate.length} {filtrate.length === 1 ? 'partita' : 'partite'} · {conteggi.vinte} vinte, {conteggi.perse} perse, {conteggi.patte} patte
              {soloValutate && ' · solo valutate'}
            </p>
          </div>

          {filtrate.length === 0 ? (
            <StatoVuoto titolo="Nessuna partita con questi filtri" testo="Prova a cambiare o azzerare i filtri." azione={<Bottone onClick={() => set(FILTRI_VUOTI)}>Azzera i filtri</Bottone>} />
          ) : (
            <div className="grid gap-2">
              {filtrate.slice(0, mostrate).map((p) => (
                <RigaPartita key={p.id} p={p} />
              ))}
              {filtrate.length > mostrate && (
                <Bottone className="mt-2 justify-self-center" onClick={altre}>
                  Mostra altre {Math.min(50, filtrate.length - mostrate)}
                </Bottone>
              )}
            </div>
          )}
        </>
      )}

      {partite.length === 0 && username && statoSync && !sync.inCorso && (
        <StatoVuoto
          titolo="Nessuna partita ancora"
          testo="Su Chess.com non ho trovato partite nel periodo scelto. Sincronizza di nuovo dopo aver giocato, oppure importa un PGN."
          azione={<Bottone onClick={() => setImportOn(true)}>Importa PGN</Bottone>}
        />
      )}

      {importOn && <PannelloImport onChiudi={() => setImportOn(false)} />}
    </>
  )
}

/** Barra di avanzamento e messaggi della sincronizzazione. */
function AvvisiSync() {
  const { inCorso, progresso, messaggio, errore, chiudiMessaggio } = useSincronizzazione()
  if (inCorso) {
    const perc = progresso && progresso.totali ? Math.round((progresso.fatti / progresso.totali) * 100) : 0
    return (
      <Card className="mb-4 p-4" role="status" aria-live="polite">
        <div className="flex justify-between gap-3 text-sm">
          <span className="font-medium">
            {progresso?.totali ? `Scarico i mesi da Chess.com: ${progresso.fatti} di ${progresso.totali}` : 'Contatto Chess.com…'}
          </span>
          {progresso && progresso.nuove > 0 && <span className="text-mut">{progresso.nuove} nuove</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-s3">
          <i className="block h-full rounded-full bg-acc transition-[width] duration-300" style={{ width: `${Math.max(4, perc)}%` }} />
        </div>
      </Card>
    )
  }
  if (!messaggio && !errore) return null
  return (
    <div role={errore ? 'alert' : 'status'} className={`mb-4 flex items-start justify-between gap-3 rounded-2xl p-4 text-sm ${errore ? 'bg-blun/15 text-blun' : 'bg-s2'}`}>
      <span>{errore ?? messaggio}</span>
      <button type="button" aria-label="Chiudi il messaggio" onClick={chiudiMessaggio} className="-m-2 grid size-9 shrink-0 place-items-center rounded-lg hover:bg-s3">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

/** Prima volta: si sceglie quanto storico scaricare. */
const quando = (ms: number) =>
  new Date(ms).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Una riga per capire se le partite arrivano: username, ultimo controllo, ultima partita data da Chess.com, versione dell'app. */
function ControlloChessCom({ username, stato, errore }: { username: string; stato: StatoSync | null; errore: string | null }) {
  const versione = import.meta.env.VITE_VERSIONE as string | undefined
  return (
    <p className="mb-4 text-xs text-mut">
      {errore ? <span className="text-blun">Controllo automatico non riuscito: {errore} </span> : null}
      {!username
        ? 'Username di Chess.com non inserito su questo dispositivo. '
        : `Chess.com «${username}»: ${stato?.ultimaSync ? `controllato ${quando(stato.ultimaSync)}.` : 'mai controllato su questo dispositivo.'} `}
      {stato?.ultimaPartita ? `Ultima partita che Chess.com mi ha dato: ${quando(stato.ultimaPartita)}. ` : ''}
      {versione ? `Versione dell'app: ${quando(Date.parse(versione))}.` : ''}
    </p>
  )
}

function PrimaSincronizzazione({ username, onAvvia }: { username: string; onAvvia: (mesi: number | null) => void }) {
  const [periodo, setPeriodo] = useState<'3' | '12' | 'tutto'>('3')
  return (
    <Card className="mb-5 grid gap-4 sm:p-6">
      <div>
        <h2 className="text-[22px] font-bold">Collega Chess.com</h2>
        <p className="mt-1 text-mut">
          Scarico le partite pubbliche di <b className="text-ink">{username}</b>. Poi basterà toccare Sincronizza: prenderò solo quelle nuove.
        </p>
      </div>
      <div>
        <p className="mb-1.5 font-medium">Quanto storico vuoi importare?</p>
        <Segmentato
          etichetta="Periodo da importare"
          valore={periodo}
          onCambia={setPeriodo}
          opzioni={[
            { valore: '3', etichetta: 'Ultimi 3 mesi' },
            { valore: '12', etichetta: 'Ultimo anno' },
            { valore: 'tutto', etichetta: 'Tutto' },
          ]}
        />
        <p className="mt-1.5 text-[13px] text-mut">Per migliorare contano soprattutto le partite recenti. Potrai sempre aggiungere PGN più vecchi.</p>
      </div>
      <div>
        <Bottone variante="primario" onClick={() => onAvvia(periodo === 'tutto' ? null : +periodo)}>
          <RefreshCw aria-hidden="true" /> Scarica le partite
        </Bottone>
      </div>
    </Card>
  )
}

/** Analisi a blocchi: le ultime 3, 10, 50, 100 partite non analizzate, oppure tutte. */
function SceltaBlocco({ totale, onScegli }: { totale: number; onScegli: (n: number) => void }) {
  const blocchi = [3, 10, 50, 100].filter((n) => n < totale)
  return (
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-s2 px-4 font-semibold hover:bg-s3">
      <Sparkles className="size-[18px]" aria-hidden="true" />
      Analizza… ({totale})
      <select
        aria-label="Quante partite analizzare"
        value=""
        onChange={(e) => {
          if (e.target.value) onScegli(Number(e.target.value))
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="" disabled>
          Quante partite analizzare?
        </option>
        {blocchi.map((n) => (
          <option key={n} value={n}>
            Le ultime {n}
          </option>
        ))}
        <option value={totale}>{totale === 1 ? 'Questa partita' : `Tutte (${totale})`}</option>
      </select>
    </label>
  )
}
