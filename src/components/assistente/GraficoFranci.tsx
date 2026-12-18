import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Analisi } from '../../db/db'
import { calcolaGrafico } from '../../lib/assistente/grafici'
import { calcolaStatistiche } from '../../lib/statistiche/calcola'
import { Barre } from '../grafici/Barre'
import { GraficoLinea } from '../grafici/Linea'

/** Un grafico nella chat di Franci, calcolato dalle partite vere. */
export function GraficoFranci({ id }: { id: string }) {
  const stat = useLiveQuery(async () => {
    const [partite, analisi] = await Promise.all([db.partite.toArray(), db.analisi.toArray()])
    return calcolaStatistiche(partite, new Map(analisi.map((a) => [a.partitaId, a] as [string, Analisi])))
  }, [])
  if (!stat) return null
  const g = calcolaGrafico(stat, id)
  if (!g) return <p className="mt-2 text-[13px] whitespace-normal text-mut">Per questo grafico non ci sono ancora abbastanza partite.</p>
  return (
    <figure className="mt-2 rounded-xl bg-s1 p-2.5 whitespace-normal">
      <figcaption className="mb-2 text-[13px] font-semibold">{g.titolo}</figcaption>
      {g.tipo === 'linea' ? (
        <GraficoLinea punti={g.punti} formattaY={g.formatta} min={g.min} max={g.max} descrizione={g.titolo} altezza={150} conPunti />
      ) : (
        <Barre barre={g.barre} massimo={g.massimo} descrizione={g.titolo} />
      )}
    </figure>
  )
}
