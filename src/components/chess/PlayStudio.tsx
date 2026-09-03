import { useEffect, useMemo, useState } from "react";
import { Chess, DEFAULT_POSITION, type Color, type PieceSymbol, type Square } from "chess.js";
import { FlipHorizontal2, Lightbulb, RotateCcw, Undo2 } from "lucide-react";

import { chooseAiMove, type Difficulty, type EngineMove } from "@/lib/chess/ai";
import {
  findHanging,
  gameOverMessage,
  hangingIfMoved,
  hangingLabels,
  opponentThreatNote,
  reviewMove,
  type CoachNote,
} from "@/lib/chess/coach";
import { evaluateFor } from "@/lib/chess/eval";
import { Button } from "@/components/ui/button";
import { Board, isPromotionMove } from "./Board";
import { CoachCard, MoveList } from "./CoachCard";
import { ChessPiece } from "./Piece";

const START_NOTE: CoachNote = {
  tone: "info",
  title: "Puzzles 830. Rapid 239.",
  body: "You already see tactics when the board is labeled as a puzzle. Games drop because the scan stops. Before every move: what did they just attack, and would they take the piece you're about to leave?",
  squares: [],
};

function applyMove(fen: string, from: Square, to: Square, promotion?: PieceSymbol) {
  const chess = new Chess(fen);
  const played = promotion
    ? chess.move({ from, to, promotion })
    : chess.move({ from, to });
  return { chess, played };
}

function capturedBy(chess: Chess, color: Color): PieceSymbol[] {
  const start = new Chess(DEFAULT_POSITION);
  const startCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const nowCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  for (const row of start.board()) {
    for (const cell of row) {
      if (cell && cell.color === color) startCounts[cell.type] += 1;
    }
  }
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.color === color) nowCounts[cell.type] += 1;
    }
  }
  const order: PieceSymbol[] = ["q", "r", "b", "n", "p"];
  const lost: PieceSymbol[] = [];
  for (const type of order) {
    const missing = startCounts[type] - nowCounts[type];
    for (let i = 0; i < missing; i += 1) lost.push(type);
  }
  return lost;
}

export function PlayStudio() {
  const [fen, setFen] = useState(DEFAULT_POSITION);
  const [stack, setStack] = useState<string[]>([DEFAULT_POSITION]);
  const [human, setHuman] = useState<Color>("w");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [coachOn, setCoachOn] = useState(true);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: Color } | null>(
    null,
  );
  const [pendingHang, setPendingHang] = useState<{
    from: Square;
    to: Square;
    promotion?: PieceSymbol;
    squares: Square[];
  } | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hint, setHint] = useState<{ from: Square; to: Square } | null>(null);
  const [note, setNote] = useState<CoachNote>(START_NOTE);
  const [thinking, setThinking] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const game = useMemo(() => new Chess(fen), [fen]);
  const orientation: Color = flipped ? (human === "w" ? "b" : "w") : human;
  const ourTurn = !game.isGameOver() && game.turn() === human && !thinking;
  const legalTargets = selected
    ? [...new Set(game.moves({ square: selected, verbose: true }).map((move) => move.to))]
    : [];
  const hanging = coachOn ? findHanging(game, human) : [];
  const evalCp = evaluateFor(game, human);
  const youLost = capturedBy(game, human);
  const theyLost = capturedBy(game, human === "w" ? "b" : "w");

  function commitFen(next: string, move: { from: Square; to: Square; san: string }, before: string) {
    setFen(next);
    setStack((current) => [...current, next]);
    setSelected(null);
    setPromotion(null);
    setPendingHang(null);
    setHint(null);
    setLastMove({ from: move.from, to: move.to });
    if (coachOn) {
      const after = new Chess(next);
      if (after.isGameOver()) setNote(gameOverMessage(after, human));
      else if (move.san) {
        const reviewed = new Chess(before);
        const verbose = reviewed.move(move.san);
        setNote(reviewMove(before, next, verbose));
      }
    }
  }

  function tryMove(
    from: Square,
    to: Square,
    opts: { promotion?: PieceSymbol; force?: boolean } = {},
  ) {
    if (!ourTurn) return;
    const promotionPiece = opts.promotion;
    const force = opts.force ?? false;
    if (coachOn && !force) {
      const hung = hangingIfMoved(fen, from, to, promotionPiece);
      if (hung.length > 0) {
        const preview = new Chess(fen);
        try {
          if (promotionPiece) preview.move({ from, to, promotion: promotionPiece });
          else preview.move({ from, to });
        } catch {
          setSelected(null);
          return;
        }
        const pending: {
          from: Square;
          to: Square;
          promotion?: PieceSymbol;
          squares: Square[];
        } = { from, to, squares: hung };
        if (promotionPiece) pending.promotion = promotionPiece;
        setPendingHang(pending);
        setNote({
          tone: "blunder",
          title: "Stop — this hangs material",
          body: `If you play this, they can take ${hangingLabels(preview, hung)}. That's the Rapid leak. Look again, or confirm if it's a real sacrifice.`,
          squares: hung,
        });
        return;
      }
    }
    try {
      const before = fen;
      const { chess, played } = applyMove(fen, from, to, promotionPiece);
      commitFen(chess.fen(), { from: played.from, to: played.to, san: played.san }, before);
    } catch {
      setSelected(null);
    }
  }

  function onSquareClick(square: Square) {
    if (!ourTurn) return;
    const piece = game.get(square);
    if (selected && legalTargets.includes(square)) {
      if (isPromotionMove(fen, selected, square)) {
        setPromotion({ from: selected, to: square, color: human });
        return;
      }
      tryMove(selected, square);
      return;
    }
    if (piece && piece.color === human) {
      setSelected(square);
      return;
    }
    setSelected(null);
  }

  function newGame(color: Color = human) {
    setHuman(color);
    setFen(DEFAULT_POSITION);
    setStack([DEFAULT_POSITION]);
    setSelected(null);
    setPromotion(null);
    setLastMove(null);
    setHint(null);
    setPendingHang(null);
    setNote(START_NOTE);
    setThinking(false);
    setFlipped(false);
  }

  function takeBack() {
    if (stack.length < 2) return;
    const steps = game.turn() === human ? 2 : 1;
    const nextStack = stack.slice(0, Math.max(1, stack.length - steps));
    const prev = nextStack[nextStack.length - 1] ?? DEFAULT_POSITION;
    setStack(nextStack);
    setFen(prev);
    setSelected(null);
    setPromotion(null);
    setHint(null);
    setLastMove(null);
    setPendingHang(null);
    setNote({
      tone: "info",
      title: "Take it back",
      body: "Good. Now look at the threat again before you move. The goal is the idea, not the result of this one game.",
      squares: [],
    });
  }

  function showHint() {
    if (!ourTurn) return;
    const move = chooseAiMove(fen, "tactician");
    if (!move) return;
    setHint({ from: move.from, to: move.to });
    setNote({
      tone: "info",
      title: `Hint: ${move.san}`,
      body: "Don't copy it blindly. Say out loud what the move does — capture, check, develop, or defend — then play it or find your own.",
      squares: [move.from, move.to],
    });
  }

  useEffect(() => {
    if (game.isGameOver()) return;
    if (game.turn() === human) return;
    let cancelled = false;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const move: EngineMove | null = chooseAiMove(fen, difficulty);
      if (cancelled || !move) {
        setThinking(false);
        return;
      }
      const { chess, played } = applyMove(fen, move.from, move.to, move.promotion);
      if (!cancelled) {
        setFen(chess.fen());
        setStack((current) => [...current, chess.fen()]);
        setLastMove({ from: played.from, to: played.to });
        setThinking(false);
        setHint(null);
        setPendingHang(null);
        if (chess.isGameOver()) setNote(gameOverMessage(chess, human));
        else if (coachOn) {
          const threat = opponentThreatNote(chess.fen(), human, played.san);
          if (threat) setNote(threat);
        }
      }
    }, 380);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fen, difficulty, human, game, coachOn]);

  const status = game.isGameOver()
    ? game.isCheckmate()
      ? game.turn() === human
        ? "Checkmate — you lost"
        : "Checkmate — you won"
      : "Game drawn"
    : thinking
      ? "Opponent is thinking"
      : game.isCheck()
        ? "Check"
        : ourTurn
          ? "Your move"
          : "Waiting";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <Board
          fen={fen}
          orientation={orientation}
          selected={selected}
          legalTargets={legalTargets}
          lastMove={lastMove}
          hint={hint}
          marked={(pendingHang?.squares.length ? pendingHang.squares : hanging.length ? hanging : note.squares)}
          onSquareClick={onSquareClick}
          disabled={!ourTurn}
          promotion={promotion}
          onPromote={(piece) => {
            if (!promotion) return;
            tryMove(promotion.from, promotion.to, { promotion: piece });
          }}
          onCancelPromotion={() => setPromotion(null)}
        />
        {pendingHang ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-sm border border-coral/60 bg-coral/10 p-3">
            <p className="mr-auto text-sm text-ivory">This move hangs a piece. Look again.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPendingHang(null);
                setSelected(null);
                setNote(START_NOTE);
              }}
            >
              Choose another
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                const forceMove: { promotion?: PieceSymbol; force: boolean } = { force: true };
                if (pendingHang.promotion) forceMove.promotion = pendingHang.promotion;
                tryMove(pendingHang.from, pendingHang.to, forceMove);
              }}
            >
              Play anyway
            </Button>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => newGame(human)}>
            <RotateCcw />
            New game
          </Button>
          <Button type="button" variant="outline" onClick={takeBack} disabled={stack.length < 2}>
            <Undo2 />
            Take back
          </Button>
          <Button type="button" variant="outline" onClick={showHint} disabled={!ourTurn}>
            <Lightbulb />
            Hint
          </Button>
          <Button type="button" variant="outline" onClick={() => setFlipped((value) => !value)}>
            <FlipHorizontal2 />
            Flip
          </Button>
        </div>
      </div>

      <aside className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-brass">Play</p>
            <h2 className="font-display text-2xl italic text-ivory">{status}</h2>
          </div>
          <p className="font-mono text-sm text-ivory/70">
            {evalCp >= 0 ? "+" : ""}
            {(evalCp / 100).toFixed(1)}
          </p>
        </div>

        {coachOn ? <CoachCard note={note} /> : null}

        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">You play</p>
          <div className="flex gap-2">
            {(["w", "b"] as const).map((color) => (
              <button
                key={color}
                type="button"
                className={human === color ? "chip chip-active" : "chip"}
                onClick={() => newGame(color)}
              >
                {color === "w" ? "White" : "Black"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">Opponent</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["beginner", "Beginner"],
                ["club", "Club"],
                ["tactician", "Tactician"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={difficulty === id ? "chip chip-active" : "chip"}
                onClick={() => setDifficulty(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-ivory/80">
          <span>Coach talking</span>
          <input
            type="checkbox"
            checked={coachOn}
            onChange={(event) => setCoachOn(event.target.checked)}
            className="size-4 accent-[oklch(0.78_0.12_85)]"
          />
        </label>

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-brass">Taken</p>
          <div className="flex min-h-8 flex-wrap items-center gap-1">
            {theyLost.length === 0 && youLost.length === 0 ? (
              <span className="text-sm text-ivory/50">Even material</span>
            ) : null}
            {theyLost.map((type, index) => (
              <ChessPiece key={`t${type}${index}`} type={type} color={human === "w" ? "b" : "w"} className="h-5 w-5" />
            ))}
            {youLost.map((type, index) => (
              <ChessPiece
                key={`y${type}${index}`}
                type={type}
                color={human}
                className="h-5 w-5 opacity-50"
              />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-brass">Scoresheet</p>
          <MoveList moves={game.history()} />
        </div>

        {hanging.length > 0 && ourTurn ? (
          <p className="text-sm text-coral">
            Loose piece on {hanging.join(", ")}. Defend it or move it before you attack.
          </p>
        ) : null}
      </aside>
    </div>
  );
}
