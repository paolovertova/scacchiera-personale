import { Link } from 'react-router'
import { classiBottone } from '../components/ui/Bottone'
import { StatoVuoto } from '../components/ui/StatoVuoto'

export default function NonTrovata() {
  return (
    <StatoVuoto
      titolo="Pagina non trovata"
      testo="Questa mossa non è legale: la pagina che cercavi non esiste."
      azione={<Link to="/" className={classiBottone('primario')}>Torna a Oggi</Link>}
    />
  )
}
