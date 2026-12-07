import { GraduationCap } from 'lucide-react'
import type { Analisi, Classe, Fase, Partita } from '../../db/db'
import { INFO_CLASSI, ORDINE_CLASSI, type Riepilogo } from '../../lib/analisi/riepilogo'
import { Card } from '../ui/Card'
import { SimboloClasse } from './SimboloClasse'

const NOMI_FASE: Record<Fase, string> = { apertura: 'Apertura', mediogioco: 'Mediogioco', finale: 'Finale' }

/** Riepilogo della partita: precisione, conteggio delle mosse per classe, fasi e momenti chiave. */
export function RiepilogoAllenatore({ partita, analisi, riepilogo, onVai }: { partita: Partita; analisi: Analisi; riepilogo: Riepilogo; onVai: (indicePosizione: number) => void }) {
  const io = partita.colore ?? 'w'
  const lui = io === 'w' ? 'b' : 'w'
  const nome = (c: 'w' | 'b') => (partita.colore ? (c === partita.colore ? 'Tu' : partita.avversario) : c === 'w' ? partita.bianco : partita.nero)
  const conta = (c: 'w' | 'b', k: Classe) => analisi.conteggi[c][k] ?? 0

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2">
        <GraduationCap className="size-5 text-acct" aria-hidden="true" />
        <h2 className="font-bold">Riepilogo dell’allenatore</h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[io, lui].map((c) => (
          <div key={c} className="rounded-xl bg-s2 p-3 text-center">
            <p className="truncate text-[13px] text-mut">{nome(c as 'w' | 'b')}</p>
            <p className="font-titolo text-[30px] leading-tight font-extrabold tabular-nums">{analisi.precisione[c as 'w' | 'b'].toFixed(1)}</p>
            <p className="text-[12px] text-mut">precisione</p>
          </div>
        ))}
      </div>

      <ul className="mt-3 grid gap-2 text-[15px]">
        {riepilogo.frasi.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-acct" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>

      {riepilogo.momenti.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[13px] font-medium text-mut">Momenti chiave</p>
          <div className="grid gap-1.5">
            {riepilogo.momenti.map((m) => (
              <button key={m.indice} type="button" onClick={() => onVai(m.indice + 1)} className="flex items-center gap-2 rounded-xl bg-s2 px-3 py-2 text-left text-sm hover:bg-s3">
                <SimboloClasse classe={m.classe} />
                <span className="font-medium">{m.testo}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {Object.keys(riepilogo.perFase).length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[13px] font-medium text-mut">La tua precisione per fase</p>
          <div className="grid gap-2">
            {(['apertura', 'mediogioco', 'finale'] as Fase[]).map((f) => {
              const d = riepilogo.perFase[f]
              if (!d) return null
              return (
                <div key={f} className="grid grid-cols-[6.5em_1fr_2.5em] items-center gap-2 text-sm">
                  <span>{NOMI_FASE[f]}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-s3">
                    <i className="block h-full rounded-full" style={{ width: `${d.precisione}%`, background: d.precisione >= 80 ? 'var(--c-best)' : d.precisione >= 60 ? 'var(--c-inac)' : 'var(--c-blun)' }} />
                  </span>
                  <b className="text-right tabular-nums">{d.precisione}</b>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-[12px] text-mut">
            <th className="pb-1 text-left font-medium">Mosse</th>
            <th className="w-16 pb-1 text-right font-medium">{nome(io)}</th>
            <th className="w-16 pb-1 text-right font-medium">{partita.colore ? 'Avv.' : nome(lui)}</th>
          </tr>
        </thead>
        <tbody>
          {ORDINE_CLASSI.map((k) => (
            <tr key={k} className="border-t border-line">
              <td className="py-1.5">
                <span className="flex items-center gap-2">
                  <SimboloClasse classe={k} /> {INFO_CLASSI[k].plurale}
                </span>
              </td>
              <td className="py-1.5 text-right font-semibold tabular-nums" style={{ color: conta(io, k) && ['inac', 'mist', 'miss', 'blun'].includes(k) ? INFO_CLASSI[k].colore : undefined }}>
                {conta(io, k)}
              </td>
              <td className="py-1.5 text-right tabular-nums text-mut">{conta(lui, k)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
