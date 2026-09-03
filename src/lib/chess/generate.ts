import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

import { PUZZLES, type Puzzle, type PuzzleTheme } from "./puzzles";

export const PUZZLE_COUNT = 4000;

const FILES = "abcdefgh";

type Cell = string | null;

function emptyBoard(): Cell[][] {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}

function setCell(board: Cell[][], file: number, rank: number, piece: string) {
  const row = board[rank];
  if (!row || file < 0 || file > 7 || rank < 0 || rank > 7) return;
  row[file] = piece;
}

function toFen(board: Cell[][], turn: Color): string {
  const ranks: string[] = [];
  for (let rank = 7; rank >= 0; rank -= 1) {
    const row = board[rank];
    if (!row) continue;
    let empty = 0;
    let text = "";
    for (let file = 0; file < 8; file += 1) {
      const piece = row[file];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        text += String(empty);
        empty = 0;
      }
      text += piece;
    }
    if (empty > 0) text += String(empty);
    ranks.push(text);
  }
  return `${ranks.join("/")} ${turn} - - 0 1`;
}

function squareName(file: number, rank: number): Square {
  return `${FILES[file]}${rank + 1}` as Square;
}

function loadBoard(board: Cell[][], turn: Color): Chess | null {
  try {
    return new Chess(toFen(board, turn));
  } catch {
    return null;
  }
}

function mateMove(chess: Chess): { san: string; from: Square; to: Square } | null {
  for (const move of chess.moves({ verbose: true })) {
    chess.move(move);
    const mate = chess.isCheckmate();
    chess.undo();
    if (mate) return { san: move.san, from: move.from, to: move.to };
  }
  return null;
}

function winningCapture(chess: Chess): { san: string; from: Square; to: Square } | null {
  const values: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let best: { san: string; from: Square; to: Square; gain: number } | null = null;
  for (const move of chess.moves({ verbose: true })) {
    if (!move.captured) continue;
    const defenders = chess.attackers(move.to, chess.turn() === "w" ? "b" : "w");
    const gain = values[move.captured] - (defenders.length === 0 ? 0 : values[move.piece]);
    if (gain < 2) continue;
    chess.move(move);
    chess.undo();
    if (!best || gain > best.gain) {
      best = { san: move.san, from: move.from, to: move.to, gain };
    }
  }
  return best;
}

function makePuzzle(
  id: string,
  title: string,
  theme: PuzzleTheme,
  chess: Chess,
  solution: { san: string; from: Square; to: Square },
  goal: string,
  hint: string,
  acceptMate: boolean,
): Puzzle {
  return {
    id,
    title,
    theme,
    fen: chess.fen(),
    side: chess.turn(),
    goal,
    hint,
    solution: [solution.san],
    acceptMate,
    highlight: [solution.from, solution.to],
  };
}

function backRank(variant: number): Puzzle | null {
  const useQueen = variant % 2 === 1;
  const rookFile = Math.floor(variant / 2) % 8;
  const queenside = Math.floor(variant / 16) % 2 === 1;
  const blackToMove = Math.floor(variant / 32) % 2 === 1;
  if (queenside && (rookFile === 1 || rookFile === 2)) return null;
  if (!queenside && (rookFile === 6 || rookFile === 5)) return null;

  const board = emptyBoard();
  if (queenside) {
    setCell(board, 1, 7, "k");
    setCell(board, 0, 6, "p");
    setCell(board, 1, 6, "p");
    setCell(board, 2, 6, "p");
    setCell(board, 1, 0, "K");
    setCell(board, 0, 1, "P");
    setCell(board, 1, 1, "P");
    setCell(board, 2, 1, "P");
  } else {
    setCell(board, 6, 7, "k");
    setCell(board, 5, 6, "p");
    setCell(board, 6, 6, "p");
    setCell(board, 7, 6, "p");
    setCell(board, 6, 0, "K");
    setCell(board, 5, 1, "P");
    setCell(board, 6, 1, "P");
    setCell(board, 7, 1, "P");
  }
  setCell(board, rookFile, 0, useQueen ? "Q" : "R");

  let chess = loadBoard(board, "w");
  if (!chess) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess) return null;
  }
  const mate = mateMove(chess);
  if (!mate) return null;
  return makePuzzle(
    `back-${variant}`,
    useQueen ? "Back-rank queen mate" : "Back-rank mate",
    "mate",
    chess,
    mate,
    "Mate in one. The king is trapped behind its own pawns.",
    "The back rank is empty. Slide the heavy piece there.",
    true,
  );
}

function cornerMate(variant: number): Puzzle | null {
  const corner = variant % 4;
  const rookFile = 1 + (Math.floor(variant / 4) % 7);
  const blackToMove = Math.floor(variant / 28) % 2 === 1;
  const board = emptyBoard();

  if (corner === 0) {
    setCell(board, 0, 7, "k");
    setCell(board, 1, 5, "K");
    setCell(board, rookFile, 0, "R");
  } else if (corner === 1) {
    setCell(board, 7, 7, "k");
    setCell(board, 6, 5, "K");
    setCell(board, 7 - rookFile, 0, "R");
  } else if (corner === 2) {
    setCell(board, 0, 0, "k");
    setCell(board, 1, 2, "K");
    setCell(board, rookFile, 7, "R");
  } else {
    setCell(board, 7, 0, "k");
    setCell(board, 6, 2, "K");
    setCell(board, 7 - rookFile, 7, "R");
  }

  let chess = loadBoard(board, "w");
  if (!chess) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess) return null;
  }
  const mate = mateMove(chess);
  if (!mate) return null;
  return makePuzzle(
    `corner-${variant}`,
    "Corner rook mate",
    "mate",
    chess,
    mate,
    "The king is stuck in the corner. One rook check ends it.",
    "Put the rook on the edge rank or file so the king has no square.",
    true,
  );
}

function hangingPiece(variant: number): Puzzle | null {
  const file = variant % 8;
  const rank = 3 + (Math.floor(variant / 8) % 4);
  const victimCycle: { letter: string; name: string }[] = [
    { letter: "q", name: "queen" },
    { letter: "r", name: "rook" },
    { letter: "b", name: "bishop" },
    { letter: "n", name: "knight" },
  ];
  const victim = victimCycle[Math.floor(variant / 32) % victimCycle.length];
  if (!victim) return null;
  const blackToMove = Math.floor(variant / 128) % 2 === 1;
  if (rank === 0) return null;

  const kingFile = file < 4 ? 6 : 1;
  const board = emptyBoard();
  setCell(board, kingFile, 0, "K");
  setCell(board, kingFile, 7, "k");
  setCell(board, file, rank, victim.letter);
  setCell(board, file, 0, "R");
  if (file === kingFile) return null;

  let chess = loadBoard(board, "w");
  if (!chess) return null;
  if (chess.isCheck()) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess || chess.isCheck()) return null;
  }
  const capture = winningCapture(chess);
  if (!capture) return null;
  return makePuzzle(
    `hang-${variant}`,
    `Loose ${victim.name}`,
    "hanging",
    chess,
    capture,
    `Take the undefended ${victim.name}. Count attackers: you have one, they have zero.`,
    `The ${victim.name} sits on an open file. Your rook can take it for free.`,
    false,
  );
}

function queenHang(variant: number): Puzzle | null {
  const file = variant % 8;
  const rank = 2 + (Math.floor(variant / 8) % 5);
  const fromFile = (file + 2 + (Math.floor(variant / 40) % 5)) % 8;
  const blackToMove = Math.floor(variant / 200) % 2 === 1;
  if (fromFile === file) return null;
  const kingFile = file === 6 ? 1 : 6;
  const board = emptyBoard();
  setCell(board, kingFile, 0, "K");
  setCell(board, 7 - kingFile, 7, "k");
  setCell(board, file, rank, "q");
  setCell(board, fromFile, rank, "Q");
  let chess = loadBoard(board, "w");
  if (!chess || chess.isCheck()) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess || chess.isCheck()) return null;
  }
  const capture = winningCapture(chess);
  if (!capture) return null;
  return makePuzzle(
    `qhang-${variant}`,
    "Queen takes queen",
    "hanging",
    chess,
    capture,
    "Two queens on the same rank. Theirs is not protected.",
    "Slide along the rank and take it.",
    false,
  );
}

function knightFork(variant: number): Puzzle | null {
  const forkFile = 2 + (variant % 5);
  const forkRank = 4 + (Math.floor(variant / 5) % 3);
  const fromFile = forkFile + (Math.floor(variant / 15) % 2 === 0 ? -1 : 1);
  const fromRank = forkRank - 2;
  const blackToMove = Math.floor(variant / 30) % 2 === 1;
  if (fromFile < 0 || fromFile > 7 || fromRank < 0 || fromRank > 7) return null;

  const board = emptyBoard();
  setCell(board, 4, 0, "K");
  setCell(board, forkFile + 1, forkRank - 2, "k");
  setCell(board, forkFile - 1, forkRank + 2, "q");
  setCell(board, forkFile + 2, forkRank + 1, "r");
  setCell(board, fromFile, fromRank, "N");

  let chess = loadBoard(board, "w");
  if (!chess || chess.isCheck()) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess || chess.isCheck()) return null;
  }
  const moves = chess.moves({ verbose: true }).filter((move) => move.to === squareName(forkFile, forkRank));
  const fork = moves[0];
  if (!fork) return null;
  return makePuzzle(
    `fork-${variant}`,
    "Knight fork",
    "fork",
    chess,
    { san: fork.san, from: fork.from, to: fork.to },
    "One knight jump checks the king and attacks another piece.",
    "Knights fork on a square that is a jump from both targets.",
    false,
  );
}

function pinWin(variant: number): Puzzle | null {
  const file = variant % 8;
  const pinRank = 4;
  const blackToMove = Math.floor(variant / 8) % 2 === 1;
  if (file === 6) return null;
  const board = emptyBoard();
  setCell(board, 6, 0, "K");
  setCell(board, file, 7, "k");
  setCell(board, file, pinRank, "n");
  setCell(board, file, 1, "R");
  setCell(board, file === 0 ? 3 : 0, 1, "Q");
  let chess = loadBoard(board, "w");
  if (!chess || chess.isCheck()) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess || chess.isCheck()) return null;
  }
  const capture = winningCapture(chess) ?? chess.moves({ verbose: true }).find((move) => move.captured);
  if (!capture) return null;
  return makePuzzle(
    `pin-${variant}`,
    "Pinned piece",
    "pin",
    chess,
    { san: capture.san, from: capture.from, to: capture.to },
    "The piece in front of the king cannot move off the line. Take it.",
    "King, piece, and your slider are on one file. Capture the pinned piece.",
    false,
  );
}

function skewerWin(variant: number): Puzzle | null {
  const file = variant % 8;
  const blackToMove = Math.floor(variant / 8) % 2 === 1;
  if (file === 6) return null;
  const board = emptyBoard();
  setCell(board, 6, 2, "K");
  setCell(board, file, 1, "k");
  setCell(board, file, 0, "q");
  setCell(board, file, 7, "R");
  let chess = loadBoard(board, "w");
  if (!chess || chess.isCheck()) return null;
  if (blackToMove) {
    chess = flipColors(chess);
    if (!chess || chess.isCheck()) return null;
  }
  const checks = chess.moves({ verbose: true }).filter((move) => {
    chess.move(move);
    const checked = chess.isCheck();
    chess.undo();
    return checked;
  });
  const move = checks[0];
  if (!move) return null;
  return makePuzzle(
    `skewer-${variant}`,
    "Skewer",
    "skewer",
    chess,
    { san: move.san, from: move.from, to: move.to },
    "Check the king so the queen behind it falls next.",
    "King and queen are lined up. Check from the far end of the line.",
    false,
  );
}

function flipColors(chess: Chess): Chess | null {
  const parts = chess.fen().split(" ");
  const placement = parts[0];
  if (!placement) return null;
  const flippedRanks = placement
    .split("/")
    .reverse()
    .map((rank) =>
      rank
        .split("")
        .map((ch) => {
          if (ch === ch.toUpperCase()) return ch.toLowerCase();
          return ch.toUpperCase();
        })
        .join(""),
    )
    .join("/");
  const turn: Color = chess.turn() === "w" ? "b" : "w";
  try {
    return new Chess(`${flippedRanks} ${turn} - - 0 1`);
  } catch {
    return null;
  }
}

const FALLBACK: Puzzle = PUZZLES[0] ?? {
  id: "fallback",
  title: "Back-rank mate",
  theme: "mate",
  fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
  side: "w",
  goal: "Mate in one.",
  hint: "Use the open back rank.",
  solution: ["Re8#"],
  acceptMate: true,
  highlight: ["e1", "e8"],
};

function generatedAt(index: number): Puzzle | null {
  const family = index % 7;
  const variant = Math.floor(index / 7);
  switch (family) {
    case 0:
      return hangingPiece(variant);
    case 1:
      return backRank(variant);
    case 2:
      return knightFork(variant);
    case 3:
      return queenHang(variant);
    case 4:
      return cornerMate(variant);
    case 5:
      return pinWin(variant);
    case 6:
      return skewerWin(variant);
    default:
      return null;
  }
}

export function themeAt(index: number): PuzzleTheme {
  const i = ((index % PUZZLE_COUNT) + PUZZLE_COUNT) % PUZZLE_COUNT;
  const curated = PUZZLES[i];
  if (curated) return curated.theme;
  switch (i % 7) {
    case 0:
    case 3:
      return "hanging";
    case 1:
    case 4:
      return "mate";
    case 2:
      return "fork";
    case 5:
      return "pin";
    default:
      return "skewer";
  }
}

export function getPuzzle(index: number): Puzzle {
  const i = ((index % PUZZLE_COUNT) + PUZZLE_COUNT) % PUZZLE_COUNT;
  const curated = PUZZLES[i];
  if (curated) return curated;
  for (let bump = 0; bump < 48; bump += 1) {
    const generated = generatedAt(i + bump * 7);
    if (generated) return { ...generated, id: `gen-${i}` };
  }
  return { ...FALLBACK, id: `fb-${i}` };
}

export function puzzleTheme(index: number): PuzzleTheme {
  return getPuzzle(index).theme;
}
