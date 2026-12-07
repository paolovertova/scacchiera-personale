import { Cloud, LogOut, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { interpretaConfig, leggiConfig, salvaConfig } from '../../lib/cloud/firebase'
import { useCloud } from '../../store/cloud'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Interruttore } from '../ui/Interruttore'
import { ModuloAccesso } from './ModuloAccesso'

const orario = (t: number) => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

/** Impostazioni del cloud: progetto Firebase, accesso e sincronizzazione tra dispositivi. */
export function PannelloCloud() {
  const cloud = useCloud()
  const { richiediAccesso, imposta } = useImpostazioni()
  const [testo, setTesto] = useState('')
  const [erroreConfig, setErroreConfig] = useState<string | null>(null)
  const [modifica, setModifica] = useState(false)
  const config = leggiConfig()

  const salva = () => {
    const c = interpretaConfig(testo)
    if (!c) {
      setErroreConfig('Non riconosco la configurazione: copia tutto il blocco firebaseConfig dalla console di Firebase.')
      return
    }
    salvaConfig(c)
    setTesto('')
    setErroreConfig(null)
    setModifica(false)
    // un progetto nuovo richiede di ricaricare Firebase da capo
    location.reload()
  }

  if (!config || modifica) {
    return (
      <div className="py-2.5">
        <p className="text-sm text-mut">
          Per avere le stesse partite su iPad e computer serve un progetto Firebase gratuito (le istruzioni sono nel README). Incolla qui il blocco{' '}
          <code className="rounded bg-s2 px-1">firebaseConfig</code> della tua app web.
        </p>
        <textarea
          aria-label="Configurazione Firebase"
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          rows={5}
          spellCheck={false}
          placeholder={'const firebaseConfig = {\n  apiKey: "…",\n  authDomain: "…",\n  projectId: "…",\n  appId: "…"\n};'}
          className="mt-2 w-full rounded-xl border border-line bg-s2 p-3 font-mono text-[13px]"
        />
        {erroreConfig && (
          <p role="alert" className="mt-1 text-sm text-[var(--c-blun)]">
            {erroreConfig}
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <Bottone piccolo variante="primario" disabled={!testo.trim()} onClick={salva}>
            Salva configurazione
          </Bottone>
          {modifica && (
            <Bottone piccolo variante="trasparente" onClick={() => setModifica(false)}>
              Annulla
            </Bottone>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="py-2.5">
        <p className="flex items-center gap-2 text-sm text-mut">
          <Cloud className="size-4" aria-hidden="true" /> Progetto <span className="font-medium text-ink">{config.projectId}</span>
        </p>
      </div>
      {!cloud.pronto ? (
        <p className="py-2.5 text-mut">Collegamento…</p>
      ) : cloud.utente ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div>
              <p className="font-medium">{cloud.utente.email}</p>
              <p className="text-[13px] text-mut" aria-live="polite">
                {cloud.inCorso
                  ? 'Sincronizzazione…'
                  : cloud.errore
                    ? cloud.errore
                    : cloud.ultima
                      ? `Ultima sincronizzazione alle ${orario(cloud.ultima)} · ${cloud.esito}`
                      : 'Non ancora sincronizzato'}
              </p>
            </div>
            <div className="flex gap-2">
              <Bottone piccolo disabled={cloud.inCorso} onClick={() => void cloud.sincronizzaOra()}>
                <RefreshCw aria-hidden="true" className={cloud.inCorso ? 'animate-spin' : undefined} /> Sincronizza ora
              </Bottone>
              <Bottone piccolo variante="trasparente" onClick={() => void cloud.esci()}>
                <LogOut aria-hidden="true" /> Esci
              </Bottone>
            </div>
          </div>
          <Interruttore
            etichetta="Chiedi l’accesso all’apertura"
            descrizione="Su questo dispositivo l’app mostra i dati solo dopo email e password"
            attivo={richiediAccesso}
            onCambia={(v) => imposta('richiediAccesso', v)}
          />
        </>
      ) : (
        <div className="py-2.5">
          <ModuloAccesso />
        </div>
      )}
      <div className="py-2.5">
        <Bottone
          piccolo
          variante="trasparente"
          onClick={() => {
            if (!confirm('Scollego questo dispositivo dal progetto Firebase? I dati restano qui.')) return
            void cloud.esci().finally(() => {
              salvaConfig(null)
              location.reload()
            })
          }}
        >
          Cambia progetto Firebase
        </Bottone>
      </div>
    </>
  )
}
