/** PGN di esempio nel formato esportato da Chess.com, con i tempi [%clk]. */
export const PGN_CHESSCOM = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.05"]
[Round "-"]
[White "paoloxem"]
[Black "lupo_di_mare"]
[Result "0-1"]
[ECO "D02"]
[ECOUrl "https://www.chess.com/openings/Queens-Pawn-Opening-Zukertort-Variation-2...d5-3.e3"]
[WhiteElo "812"]
[BlackElo "790"]
[TimeControl "600"]
[Termination "lupo_di_mare won by resignation"]
[StartTime "18:20:11"]
[EndDate "2024.03.05"]
[EndTime "18:35:02"]
[Link "https://www.chess.com/game/live/987654321"]

1. d4 {[%clk 0:09:58.5]} 1... Nf6 {[%clk 0:09:57.2]} 2. Nf3 {[%clk 0:09:50]} 2... d5 {[%clk 0:09:41.1]} 3. e3 {[%clk 0:09:30]} 3... e6 {[%clk 0:09:30.9]} 0-1
`

/** PGN di Lichess senza tempi, con il matto sulla scacchiera. */
export const PGN_LICHESS = `[Event "Casual Blitz game"]
[Site "https://lichess.org/AbCd1234"]
[Date "2024.02.10"]
[White "Amico"]
[Black "PaoloXem"]
[Result "0-1"]
[TimeControl "180+2"]
[Opening "Fool's Mate"]
[Termination "Normal"]

1. f3 e5 2. g4 Qh4# 0-1
`

export const PGN_SENZA_TAG = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *'

export function partitaApi(over: Record<string, unknown> = {}) {
  return {
    url: 'https://www.chess.com/game/live/987654321',
    pgn: PGN_CHESSCOM,
    end_time: 1709662502,
    rated: true,
    time_class: 'rapid',
    time_control: '600',
    rules: 'chess',
    white: { username: 'Paoloxem', rating: 812, result: 'resigned' },
    black: { username: 'lupo_di_mare', rating: 790, result: 'win' },
    ...over,
  }
}
