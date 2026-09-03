import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

export const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

export const MATE_SCORE = 100_000;

const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 5, 5, 0, 0, 0],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID = [
  [20, 30, 10, 0, 0, 10, 30, 20],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
];

const KING_END = [
  [-50, -30, -30, -30, -30, -30, -30, -50],
  [-30, -10, 0, 0, 0, 0, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

function pstAt(
  table: number[][],
  file: number,
  rankFromWhite: number,
  color: Color,
): number {
  const rank = color === "w" ? rankFromWhite : 7 - rankFromWhite;
  const row = table[rank];
  if (!row) return 0;
  return row[file] ?? 0;
}

export function squareFileRank(square: Square): { file: number; rank: number } {
  return {
    file: square.charCodeAt(0) - 97,
    rank: Number(square[1]) - 1,
  };
}

export function materialFor(chess: Chess, color: Color): number {
  let total = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color) continue;
      total += PIECE_VALUE[cell.type];
    }
  }
  return total;
}

function isEndgame(chess: Chess): boolean {
  let queens = 0;
  let minors = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.type === "q") queens += 1;
      if (cell.type === "n" || cell.type === "b") minors += 1;
    }
  }
  return queens === 0 || (queens === 1 && minors <= 2);
}

/** Positive is good for White. */
export function evaluate(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -MATE_SCORE : MATE_SCORE;
  }
  if (chess.isDraw()) return 0;

  const endgame = isEndgame(chess);
  let score = 0;

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      const { file, rank } = squareFileRank(cell.square);
      let pst = 0;
      switch (cell.type) {
        case "p":
          pst = pstAt(PAWN_PST, file, rank, cell.color);
          break;
        case "n":
          pst = pstAt(KNIGHT_PST, file, rank, cell.color);
          break;
        case "b":
          pst = pstAt(BISHOP_PST, file, rank, cell.color);
          break;
        case "r":
          pst = pstAt(ROOK_PST, file, rank, cell.color);
          break;
        case "q":
          pst = pstAt(QUEEN_PST, file, rank, cell.color);
          break;
        case "k":
          pst = pstAt(endgame ? KING_END : KING_MID, file, rank, cell.color);
          break;
      }
      const value = PIECE_VALUE[cell.type] + pst;
      score += cell.color === "w" ? value : -value;
    }
  }

  return score;
}

export function evaluateFor(chess: Chess, color: Color): number {
  const white = evaluate(chess);
  return color === "w" ? white : -white;
}

export function pieceName(type: PieceSymbol): string {
  switch (type) {
    case "p":
      return "pawn";
    case "n":
      return "knight";
    case "b":
      return "bishop";
    case "r":
      return "rook";
    case "q":
      return "queen";
    case "k":
      return "king";
  }
}
