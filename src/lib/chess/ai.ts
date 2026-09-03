import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";

import { evaluate, MATE_SCORE, PIECE_VALUE } from "./eval";

export type Difficulty = "beginner" | "club" | "tactician";

export type EngineMove = {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  san: string;
};

const DEPTH: Record<Difficulty, number> = {
  beginner: 1,
  club: 2,
  tactician: 3,
};

function toEngineMove(move: Move): EngineMove {
  const result: EngineMove = { from: move.from, to: move.to, san: move.san };
  if (move.promotion) result.promotion = move.promotion;
  return result;
}

function captureScore(move: Move): number {
  if (!move.captured) return 0;
  return PIECE_VALUE[move.captured] * 10 - PIECE_VALUE[move.piece];
}

function orderedMoves(chess: Chess): Move[] {
  return [...chess.moves({ verbose: true })].sort((a, b) => {
    const promo = Number(Boolean(b.promotion)) - Number(Boolean(a.promotion));
    if (promo !== 0) return promo;
    return captureScore(b) - captureScore(a);
  });
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -MATE_SCORE + ply : MATE_SCORE - ply;
  }
  if (chess.isDraw()) return 0;
  if (depth === 0) return evaluate(chess);

  const moves = orderedMoves(chess);
  if (moves.length === 0) return 0;

  if (chess.turn() === "w") {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const score = minimax(chess, depth - 1, alpha, beta, ply + 1);
      chess.undo();
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    chess.move(move);
    const score = minimax(chess, depth - 1, alpha, beta, ply + 1);
    chess.undo();
    if (score < best) best = score;
    if (score < beta) beta = score;
    if (beta <= alpha) break;
  }
  return best;
}

function scoreRootMoves(fen: string, depth: number): { move: Move; score: number }[] {
  const chess = new Chess(fen);
  const maximizing = chess.turn() === "w";
  const results: { move: Move; score: number }[] = [];

  for (const move of orderedMoves(chess)) {
    chess.move(move);
    const score = minimax(chess, depth - 1, -Infinity, Infinity, 1);
    chess.undo();
    results.push({ move, score });
  }

  results.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
  return results;
}

function noisyPick(scored: { move: Move; score: number }[], noise: number): Move {
  const first = scored[0];
  if (!first) throw new Error("No legal moves");

  let best = first;
  let bestJitter = first.score + (Math.random() * 2 - 1) * noise;
  for (const entry of scored) {
    const jitter = entry.score + (Math.random() * 2 - 1) * noise;
    const better =
      first.score >= 0
        ? jitter > bestJitter
        : jitter < bestJitter;
    if (better) {
      best = entry;
      bestJitter = jitter;
    }
  }
  return best.move;
}

export function chooseAiMove(fen: string, difficulty: Difficulty): EngineMove | null {
  const scored = scoreRootMoves(fen, DEPTH[difficulty]);
  const top = scored[0];
  if (!top) return null;

  if (difficulty === "beginner") {
    const safe = scored.filter((entry) => Math.abs(entry.score) < MATE_SCORE - 1000);
    const pool = safe.length > 0 ? safe : scored;
    return toEngineMove(noisyPick(pool, 180));
  }

  return toEngineMove(top.move);
}

export function bestMove(fen: string, depth = 2): EngineMove | null {
  const scored = scoreRootMoves(fen, depth);
  const top = scored[0];
  return top ? toEngineMove(top.move) : null;
}

export function bestScore(fen: string, depth = 2): number | null {
  const scored = scoreRootMoves(fen, depth);
  return scored[0]?.score ?? null;
}
