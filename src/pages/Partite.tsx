import { Segnaposto } from './Segnaposto'
export default function Partite() {
  return (
    <Segnaposto
      titolo="Partite"
      sottotitolo="Le tue partite di Chess.com, analizzate una volta sola."
      vuotoTitolo="Nessuna partita ancora"
      vuotoTesto="Qui sincronizzerai le partite di Chess.com o incollerai un PGN."
      fase={2}
    />
  )
}
