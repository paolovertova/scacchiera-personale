import { useState } from 'react'
import { MODELLO_PREDEFINITO, provaChiave } from '../../lib/assistente/gemini'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Interruttore } from '../ui/Interruttore'
import { Robot } from './Robot'

/** Impostazioni di Franci: quando compare, se parla da solo, chiave di Gemini per le domande libere. */
export function PannelloAllenatore() {
  const s = useImpostazioni()
  const [chiave, setChiave] = useState(s.chiaveGemini)
  const [esito, setEsito] = useState<string | null>(null)
  const [provo, setProvo] = useState(false)

  const salva = async () => {
    const k = chiave.trim()
    if (!k) {
      s.imposta('chiaveGemini', '')
      return setEsito('Chiave tolta: Franci risponde solo alle domande pronte.')
    }
    setProvo(true)
    setEsito(null)
    const errore = await provaChiave(k, s.modelloGemini || MODELLO_PREDEFINITO)
    setProvo(false)
    if (errore) return setEsito(errore)
    s.imposta('chiaveGemini', k)
    setEsito('Funziona! Ora puoi scrivere a Franci qualsiasi domanda.')
  }

  return (
    <>
      <div className="flex items-center gap-3 py-2.5">
        <Robot dimensione={40} />
        <p className="text-sm text-mut">
          Franci ti segue in tutta l’app: tocca il robottino in basso a destra per fargli domande sulla posizione, sulle aperture o sui tuoi errori.
        </p>
      </div>
      <Interruttore etichetta="Mostra Franci" descrizione="Il robottino in basso a destra" attivo={s.allenatore} onCambia={(v) => s.imposta('allenatore', v)} />
      <Interruttore
        etichetta="Commenta da solo"
        descrizione="Saluti, indizi dopo due errori, minacce durante le partite"
        attivo={s.allenatoreParla}
        onCambia={(v) => s.imposta('allenatoreParla', v)}
      />
      <div className="py-2.5">
        <label htmlFor="gemini" className="mb-1 block font-medium">
          Chiave di Google Gemini (facoltativa, gratis)
        </label>
        <p className="mb-2 text-[13px] text-mut">
          Serve solo per le domande scritte liberamente. Creala su{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="font-semibold text-acct">
            aistudio.google.com/apikey
          </a>{' '}
          con il tuo account Google («Create API key»), poi incollala qui. Resta solo su questo dispositivo. Le domande e la posizione vengono inviate a Google; con
          il piano gratuito Google può usarle per migliorare i suoi servizi.
        </p>
        <div className="flex gap-2">
          <input
            id="gemini"
            type="password"
            value={chiave}
            onChange={(e) => setChiave(e.target.value)}
            placeholder="Incolla qui la chiave"
            autoComplete="off"
            spellCheck={false}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-s2 px-3"
          />
          <Bottone variante="primario" disabled={provo || chiave.trim() === s.chiaveGemini} onClick={() => void salva()}>
            {provo ? 'Provo…' : 'Salva'}
          </Bottone>
        </div>
        {esito && (
          <p className="mt-1.5 text-[13px] text-mut" aria-live="polite">
            {esito}
          </p>
        )}
      </div>
      <div className="py-2.5">
        <label htmlFor="modello" className="mb-1 block font-medium">
          Modello di Gemini
        </label>
        <input
          id="modello"
          value={s.modelloGemini}
          onChange={(e) => s.imposta('modelloGemini', e.target.value.trim())}
          placeholder={MODELLO_PREDEFINITO}
          autoCapitalize="off"
          spellCheck={false}
          className="min-h-11 w-full rounded-xl border border-line bg-s2 px-3"
        />
        <p className="mt-1.5 text-[13px] text-mut">Lascia vuoto per usare sempre l’ultimo modello «Flash», veloce e gratuito.</p>
      </div>
    </>
  )
}
