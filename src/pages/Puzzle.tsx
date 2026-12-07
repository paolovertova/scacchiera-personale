import { Segnaposto } from './Segnaposto'
export default function Puzzle() {
  return (
    <Segnaposto
      titolo="Puzzle"
      sottotitolo="Esercizi creati dai tuoi errori, con ripasso a intervalli."
      vuotoTitolo="Ancora nessun puzzle"
      vuotoTesto="Ogni errore grave nelle tue partite diventerà un puzzle da risolvere."
      fase={5}
    />
  )
}
