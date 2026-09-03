import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";

import { bestMove } from "./ai";
import { evaluateFor, PIECE_VALUE, pieceName } from "./eval";

export type CoachTone = "good" | "ok" | "mistake" | "blunder" | "info";

export type CoachNote = {
  tone: CoachTone;
  title: string;
  body: string;
  squares: Square[];
};

export type HangingPiece = {
  square: Square;
  type: string;
};

export function hangingLabels(chess: Chess, squares: Square[]): string {
  return squares
    .map((square) => {
      const piece = chess.get(square);
      return piece ? `${pieceName(piece.type)} on ${square}` : square;
    })
    .join(", ");
}

export function hangingIfMoved(
  fen: string,
  from: Square,
  to: Square,
  promotion?: PieceSymbol,
): Square[] {
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece) return [];
  try {
    if (promotion) chess.move({ from, to, promotion });
    else chess.move({ from, to });
  } catch {
    return [];
  }
  return findHanging(chess, piece.color);
}

export function opponentThreatNote(afterFen: string, human: Color, san: string): CoachNote | null {
  const after = new Chess(afterFen);
  const hanging = findHanging(after, human);
  if (hanging.length === 0) return null;
  return {
    tone: "blunder",
    title: `They just attacked ${hangingLabels(after, hanging)}`,
    body: `After ${san}, treat this like a puzzle. Don't start a new plan until that piece is safe or traded on purpose.`,
    squares: hanging,
  };
}

export function findHanging(chess: Chess, color: Color): Square[] {
  const opp: Color = color === "w" ? "b" : "w";
  const hanging: Square[] = [];

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type === "k") continue;
      const attackers = chess.attackers(cell.square, opp);
      if (attackers.length === 0) continue;

      const defenders = chess.attackers(cell.square, color);
      let cheapest = Infinity;
      for (const attackerSquare of attackers) {
        const attacker = chess.get(attackerSquare);
        if (!attacker) continue;
        cheapest = Math.min(cheapest, PIECE_VALUE[attacker.type]);
      }

      const undefended = defenders.length === 0;
      const underpriced = cheapest < PIECE_VALUE[cell.type];
      if (undefended || underpriced) hanging.push(cell.square);
    }
  }

  return hanging;
}

function undevelopedCount(chess: Chess, color: Color): number {
  const squares: Square[] =
    color === "w" ? ["b1", "c1", "f1", "g1"] : ["b8", "c8", "f8", "g8"];
  let count = 0;
  for (const square of squares) {
    const piece = chess.get(square);
    if (piece && piece.color === color && (piece.type === "n" || piece.type === "b")) {
      count += 1;
    }
  }
  return count;
}

function kingStillCenter(chess: Chess, color: Color): boolean {
  const kingSquare: Square = color === "w" ? "e1" : "e8";
  const rights = chess.getCastlingRights(color);
  return Boolean(chess.get(kingSquare)?.type === "k" && (rights["k"] || rights["q"]));
}

function openingNote(move: Move, chess: Chess): CoachNote | null {
  if (chess.moveNumber() > 8) return null;
  const san = move.san;

  if (san === "O-O" || san === "O-O-O") {
    return {
      tone: "good",
      title: "King tucked away",
      body: "Castling connects the rooks and gets the king off the open center files. Do this in most games.",
      squares: [move.to],
    };
  }

  if (/^N[a-h]?[1-8]?x?[c-f][3-6]/.test(san) || san === "Nf3" || san === "Nc3" || san === "Nf6" || san === "Nc6") {
    return {
      tone: "good",
      title: "Knight toward the center",
      body: "Knights belong on c3/f3 (or c6/f6). They control d4/e4/d5/e5 — the squares that decide the opening.",
      squares: [move.to],
    };
  }

  if (san === "e4" || san === "d4" || san === "e5" || san === "d5") {
    return {
      tone: "good",
      title: "Take the center",
      body: "Center pawns free bishops and claim space. From here, develop pieces — don't push more pawns yet.",
      squares: [move.to],
    };
  }

  if (move.piece === "q" && chess.moveNumber() <= 5 && !move.captured) {
    return {
      tone: "info",
      title: "Queen came out early",
      body: "The queen gets chased by developing pieces. Finish knights and bishops first unless you are winning material.",
      squares: [move.to],
    };
  }

  if ((san === "h4" || san === "a4" || san === "h5" || san === "a5") && chess.moveNumber() <= 6) {
    return {
      tone: "mistake",
      title: "Wing pawn, undeveloped pieces",
      body: "Edge pawn lunges don't help you castle. Bring a knight or bishop out instead.",
      squares: [move.from, move.to],
    };
  }

  return null;
}

export function reviewMove(beforeFen: string, afterFen: string, move: Move): CoachNote {
  const before = new Chess(beforeFen);
  const after = new Chess(afterFen);
  const you = move.color;

  if (after.isCheckmate()) {
    return {
      tone: "good",
      title: "Checkmate",
      body: `${move.san} ends the game. Notice which squares the king couldn't run to — that's the pattern to hunt next game.`,
      squares: [move.to],
    };
  }

  if (after.isStalemate()) {
    return {
      tone: "mistake",
      title: "Stalemate",
      body: "The opponent has no legal move and is not in check, so it's a draw. Leave the king one flight square, or check while you trap them.",
      squares: [move.to],
    };
  }

  const hangingAfter = findHanging(after, you);
  const worstHang = hangingAfter[0];
  if (worstHang) {
    const piece = after.get(worstHang);
    return {
      tone: "blunder",
      title: `You hung the ${piece ? pieceName(piece.type) : "piece"}`,
      body: `After ${move.san}, the ${piece ? pieceName(piece.type) : "piece"} on ${worstHang} can be taken. Before you let go, ask: is this piece protected, and can they take it for free?`,
      squares: [worstHang, move.to],
    };
  }

  const missedMate = before.moves({ verbose: true }).find((candidate) => {
    before.move(candidate);
    const mate = before.isCheckmate();
    before.undo();
    return mate;
  });
  if (missedMate && missedMate.san !== move.san) {
    return {
      tone: "mistake",
      title: "Mate was on the board",
      body: `${missedMate.san} was checkmate. Always scan: can I check, and does the king have an escape?`,
      squares: [missedMate.from, missedMate.to],
    };
  }

  const evalBefore = evaluateFor(before, you);
  const evalAfter = evaluateFor(after, you);
  const drop = evalBefore - evalAfter;
  const hint = bestMove(beforeFen, 2);

  if (drop >= 280) {
    return {
      tone: "blunder",
      title: "This move loses a lot",
      body: hint
        ? `${move.san} drops the position. The engine wanted ${hint.san}. Look at what they can take, check, or fork next.`
        : `${move.san} drops the position. Look at captures and checks you allowed.`,
      squares: hint ? [hint.from, hint.to, move.to] : [move.to],
    };
  }

  if (drop >= 140) {
    return {
      tone: "mistake",
      title: "There's a cleaner move",
      body: hint
        ? `${move.san} is playable-ish, but ${hint.san} keeps more. Compare what each move does to the center and to loose pieces.`
        : `${move.san} gives ground. Look for a developing move that also defends.`,
      squares: hint ? [hint.from, hint.to] : [move.to],
    };
  }

  const opening = openingNote(move, after);
  if (opening) return opening;

  if (move.captured) {
    return {
      tone: "good",
      title: `Won a ${pieceName(move.captured)}`,
      body: "Captures are only good if the recapture doesn't lose more. This one is fine — now develop and castle if you haven't.",
      squares: [move.to],
    };
  }

  if (after.isCheck()) {
    return {
      tone: "ok",
      title: "Check",
      body: "Useful if it wins time or material. Useless if they just develop while they escape. What does the check actually threaten?",
      squares: [move.to],
    };
  }

  if (kingStillCenter(after, you) && after.moveNumber() >= 8) {
    return {
      tone: "info",
      title: "Castle soon",
      body: "Your king is still on its starting square. One open file and a tactic appears. Finish development and castle.",
      squares: [you === "w" ? "e1" : "e8"],
    };
  }

  if (undevelopedCount(after, you) >= 2 && after.moveNumber() >= 6) {
    return {
      tone: "info",
      title: "Pieces still at home",
      body: "A piece on the back rank isn't playing. Knights and bishops should come out before extra pawn moves.",
      squares: [move.to],
    };
  }

  if (evalAfter > evalBefore + 40) {
    return {
      tone: "good",
      title: "Improves the position",
      body: `${move.san} gains ground. Keep asking the same three questions: captures, checks, and what they threaten.`,
      squares: [move.to],
    };
  }

  return {
    tone: "ok",
    title: "Quiet move",
    body: `${move.san} doesn't hang anything. Next: fight for the center, develop the last minor pieces, and get the king safe.`,
    squares: [move.to],
  };
}

export function gameOverMessage(chess: Chess, human: Color): CoachNote {
  if (chess.isCheckmate()) {
    const youWon = chess.turn() !== human;
    return {
      tone: youWon ? "good" : "blunder",
      title: youWon ? "You won by checkmate" : "Checkmated",
      body: youWon
        ? "Replay the last five moves. The pattern that trapped the king is worth remembering."
        : "Look at the checking piece and the squares around your king. Most mates are a back rank, a queen on f7/f2, or a knight fork you didn't see.",
      squares: [],
    };
  }
  if (chess.isStalemate()) {
    return {
      tone: "info",
      title: "Draw by stalemate",
      body: "When you're winning, give the king a square. When you're losing, stalemate is a resource.",
      squares: [],
    };
  }
  if (chess.isDraw()) {
    return {
      tone: "info",
      title: "Draw",
      body: "Insufficient material, repetition, or the fifty-move rule. In training games, play on for mate practice unless the board is truly empty.",
      squares: [],
    };
  }
  return {
    tone: "info",
    title: "Game over",
    body: "Start another and pick one thing to watch: hanging pieces, the center, or king safety.",
    squares: [],
  };
}
