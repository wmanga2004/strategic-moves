import { useMemo, useState } from "react";
import { Chess, DEFAULT_POSITION, type Color, type PieceSymbol, type Square } from "chess.js";
import { RotateCcw } from "lucide-react";

import { OPENINGS, type Opening } from "@/lib/chess/openings";
import { Button } from "@/components/ui/button";
import { Board, isPromotionMove } from "./Board";
import { CoachCard } from "./CoachCard";

function plyFen(opening: Opening, ply: number): { fen: string; last: { from: Square; to: Square } | null } {
  const chess = new Chess(DEFAULT_POSITION);
  let last: { from: Square; to: Square } | null = null;
  for (let i = 0; i < ply; i += 1) {
    const step = opening.line[i];
    if (!step) break;
    const played = chess.move(step.san);
    last = { from: played.from, to: played.to };
  }
  return { fen: chess.fen(), last };
}

export function OpeningStudio() {
  const initial = OPENINGS[0] as Opening;
  const [openingId, setOpeningId] = useState(initial.id);
  const opening = OPENINGS.find((item) => item.id === openingId) ?? initial;
  const [ply, setPly] = useState(0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: Color } | null>(
    null,
  );
  const [miss, setMiss] = useState(false);
  const [done, setDone] = useState(false);

  const { fen, last } = useMemo(() => plyFen(opening, ply), [opening, ply]);
  const game = useMemo(() => new Chess(fen), [fen]);
  const humanToMove =
    !done &&
    ply < opening.line.length &&
    ((opening.playAs === "w" && ply % 2 === 0) || (opening.playAs === "b" && ply % 2 === 1));

  const expected = opening.line[ply];
  const legalTargets = selected
    ? [...new Set(game.moves({ square: selected, verbose: true }).map((move) => move.to))]
    : [];

  function reset(next = opening) {
    setOpeningId(next.id);
    setPly(next.playAs === "b" ? 1 : 0);
    setSelected(null);
    setPromotion(null);
    setMiss(false);
    setDone(false);
  }

  function advance() {
    const nextPly = ply + 1;
    if (nextPly >= opening.line.length) {
      setPly(nextPly);
      setDone(true);
      setMiss(false);
      return;
    }
    const nextHuman =
      (opening.playAs === "w" && nextPly % 2 === 0) ||
      (opening.playAs === "b" && nextPly % 2 === 1);
    if (!nextHuman) {
      setPly(nextPly + 1);
      if (nextPly + 1 >= opening.line.length) setDone(true);
    } else {
      setPly(nextPly);
    }
    setMiss(false);
    setSelected(null);
  }

  function playUserMove(from: Square, to: Square, promotionPiece?: PieceSymbol) {
    if (!humanToMove || !expected) return;
    const chess = new Chess(fen);
    let played;
    try {
      played = promotionPiece
        ? chess.move({ from, to, promotion: promotionPiece })
        : chess.move({ from, to });
    } catch {
      setSelected(null);
      return;
    }
    if (played.san === expected.san) {
      advance();
      return;
    }
    setMiss(true);
    setSelected(null);
    setPromotion(null);
  }

  function onSquareClick(square: Square) {
    if (!humanToMove) return;
    const piece = game.get(square);
    if (selected && legalTargets.includes(square)) {
      if (isPromotionMove(fen, selected, square)) {
        setPromotion({ from: selected, to: square, color: opening.playAs });
        return;
      }
      playUserMove(selected, square);
      return;
    }
    if (piece && piece.color === opening.playAs) {
      setSelected(square);
      return;
    }
    setSelected(null);
  }

  const note = done
    ? {
        tone: "good" as const,
        title: "That's the tabiya",
        body: `You walked the ${opening.name}. Replay it tomorrow from memory, then look up one typical middlegame plan from this structure.`,
        squares: [] as Square[],
      }
    : miss
      ? {
          tone: "mistake" as const,
          title: `Book move is ${expected?.san ?? ""}`,
          body: expected?.note ?? "",
          squares: [] as Square[],
        }
      : {
          tone: "info" as const,
          title: expected ? `Play ${expected.san}` : "Line complete",
          body: expected?.note ?? opening.idea,
          squares: [] as Square[],
        };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <Board
          fen={fen}
          orientation={opening.playAs}
          selected={selected}
          legalTargets={legalTargets}
          lastMove={last}
          hint={null}
          marked={[]}
          onSquareClick={onSquareClick}
          disabled={!humanToMove}
          promotion={promotion}
          onPromote={(piece) => {
            if (!promotion) return;
            playUserMove(promotion.from, promotion.to, piece);
          }}
          onCancelPromotion={() => setPromotion(null)}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => reset(opening)}>
            <RotateCcw />
            Restart line
          </Button>
        </div>
      </div>

      <aside className="space-y-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">
            {opening.eco} · play as {opening.playAs === "w" ? "White" : "Black"}
            {opening.for1000 ? " · to 1000" : " · later"}
          </p>
          <h2 className="font-display text-2xl italic text-ivory">{opening.name}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ivory/75">{opening.why}</p>
          <p className="mt-2 text-sm leading-relaxed text-ivory/60">{opening.idea}</p>
        </div>

        <CoachCard note={note} />

        <ol className="space-y-1 font-mono text-[13px] text-ivory/80">
          {opening.line.map((step, stepIndex) => (
            <li
              key={`${step.san}-${stepIndex}`}
              className={
                stepIndex === ply && !done
                  ? "text-brass"
                  : stepIndex < ply
                    ? "text-ivory"
                    : "text-ivory/40"
              }
            >
              {stepIndex % 2 === 0 ? `${Math.floor(stepIndex / 2) + 1}. ` : ""}
              {step.san}
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap gap-2">
          {OPENINGS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === opening.id ? "chip chip-active" : "chip"}
              onClick={() => reset(item)}
            >
              {item.for1000 ? `${item.name} · 1000` : item.name}
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
