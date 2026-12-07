import { Link } from 'react-router'
import { classiBottone } from '../components/ui/Bottone'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { StatoVuoto } from '../components/ui/StatoVuoto'

/** Pagina di una sezione non ancora costruita: dice cosa arriverà e in quale fase. */
export function Segnaposto({
  titolo,
  sottotitolo,
  vuotoTitolo,
  vuotoTesto,
  fase,
}: {
  titolo: string
  sottotitolo: string
  vuotoTitolo: string
  vuotoTesto: string
  fase: number
}) {
  return (
    <>
      <IntestazionePagina titolo={titolo} sottotitolo={sottotitolo} />
      <StatoVuoto
        titolo={vuotoTitolo}
        testo={`${vuotoTesto} (In arrivo con la Fase ${fase}.)`}
        azione={
          <Link to="/scacchiera" className={classiBottone('normale')}>
            Apri la scacchiera libera
          </Link>
        }
      />
    </>
  )
}
