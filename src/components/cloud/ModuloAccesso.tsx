import { useState } from 'react'
import { reimpostaPassword, messaggioErrore } from '../../lib/cloud/firebase'
import { useCloud } from '../../store/cloud'
import { Bottone } from '../ui/Bottone'

/** Email e password: accedi oppure crea l'account la prima volta. */
export function ModuloAccesso() {
  const { accedi, errore } = useCloud()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nuovo, setNuovo] = useState(false)
  const [attesa, setAttesa] = useState(false)
  const [avviso, setAvviso] = useState<string | null>(null)

  const invia = async (e: React.FormEvent) => {
    e.preventDefault()
    setAttesa(true)
    setAvviso(null)
    try {
      await accedi(email, password, nuovo)
    } catch {
      /* il messaggio è nello stato */
    } finally {
      setAttesa(false)
    }
  }

  return (
    <form onSubmit={invia} className="grid gap-3">
      <label className="grid gap-1.5">
        <span className="font-medium">Email</span>
        <input
          type="email"
          required
          autoComplete="username"
          autoCapitalize="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-11 rounded-xl border border-line bg-s2 px-3"
        />
      </label>
      <label className="grid gap-1.5">
        <span className="font-medium">Password</span>
        <input
          type="password"
          required
          minLength={6}
          autoComplete={nuovo ? 'new-password' : 'current-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="min-h-11 rounded-xl border border-line bg-s2 px-3"
        />
      </label>
      {errore && (
        <p role="alert" className="text-sm text-[var(--c-blun)]">
          {errore}
        </p>
      )}
      {avviso && <p className="text-sm text-mut">{avviso}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Bottone type="submit" variante="primario" disabled={attesa}>
          {attesa ? 'Un momento…' : nuovo ? 'Crea l’account' : 'Accedi'}
        </Bottone>
        <Bottone variante="trasparente" piccolo onClick={() => setNuovo(!nuovo)}>
          {nuovo ? 'Ho già un account' : 'Prima volta? Crea l’account'}
        </Bottone>
        {!nuovo && (
          <Bottone
            variante="trasparente"
            piccolo
            disabled={!email}
            onClick={() =>
              reimpostaPassword(email.trim()).then(
                () => setAvviso('Ti ho mandato un’email per scegliere una nuova password.'),
                (e) => setAvviso(messaggioErrore(e)),
              )
            }
          >
            Password dimenticata
          </Bottone>
        )}
      </div>
    </form>
  )
}
