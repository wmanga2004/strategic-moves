import { useEffect, useMemo, useState } from "react";
import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from "lucide-react";

import { getPuzzle, PUZZLE_COUNT, themeAt } from "@/lib/chess/generate";
import { THEME_LABEL, type Puzzle, type PuzzleTheme } from "@/lib/chess/puzzles";
import { Button } from "@/components/ui/button";
import { Board, isPromotionMove } from "./Board";
import { CoachCard } from "./CoachCard";

const STORAGE_KEY = "sm-puzzles-solved-v2";
const INDEX_KEY = "sm-puzzle-index";

const THEMES: (PuzzleTheme | "all")[] = [
  "all",
  "hanging",
  "mate",
  "fork",
  "pin",
  "skewer",
  "discovery",
];

function loadSolved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveSolved(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function nextIndex(from: number, theme: PuzzleTheme | "all", step: number): number {
  if (theme === "all") return (from + step + PUZZLE_COUNT) % PUZZLE_COUNT;
  for (let offset = 1; offset <= PUZZLE_COUNT; offset += 1) {
    const index = (from + step * offset + PUZZLE_COUNT) % PUZZLE_COUNT;
    if (themeAt(index) === theme) return index;
  }
  return from;
}

type PuzzleStudioProps = {
  initialTheme?: PuzzleTheme | "all";
};

export function PuzzleStudio({ initialTheme = "all" }: PuzzleStudioProps) {
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [theme, setTheme] = useState<PuzzleTheme | "all">(initialTheme);
  const [index, setIndex] = useState(0);
  const puzzle = getPuzzle(index);
  const [fen, setFen] = useState(puzzle.fen);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: Color } | null>(
    null,
  );
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hint, setHint] = useState<{ from: Square; to: Square } | null>(null);
  const [misses, setMisses] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showHintText, setShowHintText] = useState(false);

  useEffect(() => {
    setSolvedIds(loadSolved());
    const saved = Number(window.localStorage.getItem(INDEX_KEY) ?? "0");
    if (Number.isFinite(saved) && saved >= 0) setIndex(Math.floor(saved) % PUZZLE_COUNT);
  }, []);

  useEffect(() => {
    setTheme(initialTheme);
    if (initialTheme !== "all") {
      setIndex((current) => nextIndex(current, initialTheme, 1));
    }
  }, [initialTheme]);

  const game = useMemo(() => new Chess(fen), [fen]);
  const legalTargets = selected
    ? [...new Set(game.moves({ square: selected, verbose: true }).map((move) => move.to))]
    : [];

  function show(next: Puzzle, nextIndex: number) {
    setIndex(nextIndex);
    window.localStorage.setItem(INDEX_KEY, String(nextIndex));
    setFen(next.fen);
    setSelected(null);
    setPromotion(null);
    setLastMove(null);
    setHint(null);
    setMisses(0);
    setSolved(false);
    setShowHintText(false);
  }

  function jump(step: number) {
    const next = nextIndex(index, theme, step);
    show(getPuzzle(next), next);
  }

  function markSolved() {
    setSolved(true);
    setSolvedIds((current) => {
      if (current.includes(puzzle.id)) return current;
      const next = [...current, puzzle.id];
      saveSolved(next);
      return next;
    });
  }

  function playUserMove(from: Square, to: Square, promotionPiece?: PieceSymbol) {
    if (solved) return;
    const before = new Chess(fen);
    let played;
    try {
      played = promotionPiece
        ? before.move({ from, to, promotion: promotionPiece })
        : before.move({ from, to });
    } catch {
      setSelected(null);
      return;
    }

    const expected = (puzzle.solution[0] ?? "").replace(/[+#]/g, "");
    const playedSan = played.san.replace(/[+#]/g, "");
    const ok = playedSan === expected || (puzzle.acceptMate && before.isCheckmate());

    setFen(before.fen());
    setLastMove({ from: played.from, to: played.to });
    setSelected(null);
    setPromotion(null);

    if (ok) {
      markSolved();
      return;
    }

    setMisses((count) => count + 1);
    window.setTimeout(() => {
      setFen(puzzle.fen);
      setLastMove(null);
    }, 650);
  }

  function onSquareClick(square: Square) {
    if (solved) return;
    const piece = game.get(square);
    if (selected && legalTargets.includes(square)) {
      if (isPromotionMove(fen, selected, square)) {
        setPromotion({ from: selected, to: square, color: puzzle.side });
        return;
      }
      playUserMove(selected, square);
      return;
    }
    if (piece && piece.color === puzzle.side) {
      setSelected(square);
      return;
    }
    setSelected(null);
  }

  function revealHint() {
    setShowHintText(true);
    const chess = new Chess(puzzle.fen);
    try {
      const move = chess.move(puzzle.solution[0] ?? "");
      setHint({ from: move.from, to: move.to });
    } catch {
      setHint(null);
    }
  }

  const jumpValue = index + 1;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <Board
          fen={fen}
          orientation={puzzle.side}
          selected={selected}
          legalTargets={legalTargets}
          lastMove={lastMove}
          hint={hint}
          marked={solved ? [] : puzzle.highlight}
          onSquareClick={onSquareClick}
          disabled={solved}
          promotion={promotion}
          onPromote={(piece) => {
            if (!promotion) return;
            playUserMove(promotion.from, promotion.to, piece);
          }}
          onCancelPromotion={() => setPromotion(null)}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => jump(-1)}>
            <ChevronLeft />
            Prev
          </Button>
          <Button type="button" variant="secondary" onClick={() => show(puzzle, index)}>
            <RotateCcw />
            Reset
          </Button>
          <Button type="button" variant="outline" onClick={revealHint} disabled={solved}>
            <Lightbulb />
            Hint
          </Button>
          <Button type="button" onClick={() => jump(1)}>
            Next
            <ChevronRight />
          </Button>
        </div>
      </div>

      <aside className="space-y-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">
            {THEME_LABEL[puzzle.theme]} · {index + 1} / {PUZZLE_COUNT.toLocaleString()}
          </p>
          <h2 className="font-display text-2xl italic text-ivory">{puzzle.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ivory/75">{puzzle.goal}</p>
        </div>

        {solved ? (
          <CoachCard
            note={{
              tone: "good",
              title: misses === 0 ? "First try" : "Got it",
              body: `${puzzle.solution[0]} — say ${THEME_LABEL[puzzle.theme].toLowerCase()} out loud. That's how it shows up in Rapid.`,
              squares: [],
            }}
          />
        ) : misses > 0 ? (
          <CoachCard
            note={{
              tone: "mistake",
              title: "Not that move",
              body: showHintText
                ? puzzle.hint
                : "Checks, captures, threats. Same order as a rated game.",
              squares: [],
            }}
          />
        ) : (
          <CoachCard
            note={{
              tone: "info",
              title: puzzle.side === "w" ? "White to play" : "Black to play",
              body: "Files a–h run along the bottom, ranks 1–8 up the left. Name the square before you grab the piece.",
              squares: [],
            }}
          />
        )}

        {showHintText && !solved ? <p className="text-sm text-brass">{puzzle.hint}</p> : null}

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-brass">Theme</p>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((item) => (
              <button
                key={item}
                type="button"
                className={theme === item ? "chip chip-active" : "chip"}
                onClick={() => {
                  setTheme(item);
                  const next = nextIndex(index, item, 1);
                  show(getPuzzle(next), next);
                }}
              >
                {item === "all" ? "All" : THEME_LABEL[item]}
              </button>
            ))}
          </div>
        </div>

        <label className="block text-sm text-ivory/80">
          Jump to #
          <input
            type="number"
            min={1}
            max={PUZZLE_COUNT}
            value={jumpValue}
            onChange={(event) => {
              const value = Number(event.target.value) - 1;
              if (!Number.isFinite(value)) return;
              const next = Math.min(PUZZLE_COUNT - 1, Math.max(0, Math.floor(value)));
              show(getPuzzle(next), next);
            }}
            className="mt-1 h-11 w-full border border-brass/30 bg-transparent px-3 font-mono text-ivory"
          />
        </label>

        <p className="text-sm text-ivory/60">
          Solved {solvedIds.length.toLocaleString()} unique puzzles in this bank of{" "}
          {PUZZLE_COUNT.toLocaleString()}.
        </p>
      </aside>
    </div>
  );
}
