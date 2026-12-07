import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { importaPgn, type EsitoImportPgn } from '../../lib/import/importaPgn'
import { ErroreImport } from '../../lib/import/pgn'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Finestra } from '../ui/Finestra'
import { Segmentato } from '../ui/Segmentato'

/** Import di PGN incollati o da file .pgn (anche più partite per file). */
export function PannelloImport({ onChiudi }: { onChiudi: () => void }) {
  const username = useImpostazioni((s) => s.usernameChessCom)
  const [testo, setTesto] = useState('')
  const [colore, setColore] = useState<'auto' | 'w' | 'b'>('auto')
  const [esito, setEsito] = useState<EsitoImportPgn | null>(null)
  const [errore, setErrore] = useState<string | null>(null)
  const [lavoro, setLavoro] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  async function importa(contenuto: string) {
    setLavoro(true)
    setErrore(null)
    setEsito(null)
    try {
      setEsito(await importaPgn(contenuto, username, colore === 'auto' ? undefined : colore))
      setTesto('')
    } catch (e) {
      setErrore(e instanceof ErroreImport ? e.message : 'Non sono riuscito a leggere il PGN.')
    } finally {
      setLavoro(false)
    }
  }

  async function daFile(files: FileList | null) {
    if (!files?.length) return
    const testi = await Promise.all([...files].map((f) => f.text()))
    await importa(testi.join('\n\n'))
    if (file.current) file.current.value = ''
  }

  return (
    <Finestra titolo="Importa PGN" onChiudi={onChiudi}>
      <div className="grid gap-4">
        <div>
          <label htmlFor="pgn" className="mb-1.5 block font-medium">
            Incolla una o più partite
          </label>
          <textarea
            id="pgn"
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            rows={7}
            placeholder={'[Event "Live Chess"]\n[White "paoloxem"]\n…\n\n1. e4 e5 2. Cf3 …'}
            className="w-full rounded-xl border border-line bg-s2 p-3 font-mono text-[13px] leading-relaxed"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <div>
          <p className="mb-1.5 font-medium">Con che colore giocavi?</p>
          <Segmentato
            etichetta="Il mio colore"
            valore={colore}
            onCambia={setColore}
            opzioni={[
              { valore: 'auto', etichetta: 'Automatico' },
              { valore: 'w', etichetta: 'Bianco' },
              { valore: 'b', etichetta: 'Nero' },
            ]}
          />
          <p className="mt-1.5 text-[13px] text-mut">
            {colore === 'auto'
              ? `Lo riconosco dallo username${username ? ` "${username}"` : ''}. Se non lo trovo, potrai sceglierlo dopo.`
              : 'Uso questo colore solo per le partite in cui il tuo username non compare.'}
          </p>
        </div>

        {errore && (
          <p role="alert" className="rounded-xl bg-blun/15 p-3 text-sm text-blun">
            {errore}
          </p>
        )}
        {esito && <Riepilogo esito={esito} />}

        <div className="flex flex-wrap gap-2">
          <Bottone variante="primario" onClick={() => importa(testo)} disabled={!testo.trim() || lavoro}>
            {lavoro ? 'Importo…' : 'Importa'}
          </Bottone>
          <Bottone onClick={() => file.current?.click()} disabled={lavoro}>
            <FileUp aria-hidden="true" /> Scegli file .pgn
          </Bottone>
          <input ref={file} type="file" accept=".pgn,application/x-chess-pgn,text/plain" multiple hidden onChange={(e) => daFile(e.target.files)} />
        </div>
      </div>
    </Finestra>
  )
}

function Riepilogo({ esito }: { esito: EsitoImportPgn }) {
  const righe = [
    esito.nuove > 0 && `${esito.nuove === 1 ? '1 partita importata' : `${esito.nuove} partite importate`}.`,
    esito.doppie > 0 && `${esito.doppie === 1 ? '1 era già presente' : `${esito.doppie} erano già presenti`}.`,
    esito.senzaColore > 0 && `${esito.senzaColore === 1 ? 'In 1 partita' : `In ${esito.senzaColore} partite`} non ho trovato il tuo username: scegli il colore aprendo la partita.`,
  ].filter(Boolean)
  return (
    <div role="status" className="grid gap-1 rounded-xl bg-s2 p-3 text-sm">
      {righe.map((r) => (
        <p key={r as string}>{r}</p>
      ))}
      {esito.errori.length > 0 && (
        <details className="text-blun">
          <summary className="cursor-pointer">{esito.errori.length === 1 ? '1 partita non letta' : `${esito.errori.length} partite non lette`}</summary>
          <ul className="mt-1 list-disc pl-5">
            {esito.errori.slice(0, 10).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
