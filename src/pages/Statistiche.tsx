import { Segnaposto } from './Segnaposto'
export default function Statistiche() {
  return (
    <Segnaposto
      titolo="Statistiche"
      sottotitolo="Dove perdi punti e come stai migliorando."
      vuotoTitolo="Servono partite analizzate"
      vuotoTesto="Precisione nel tempo, errori per fase, aperture migliori e peggiori, gestione del tempo."
      fase={6}
    />
  )
}
