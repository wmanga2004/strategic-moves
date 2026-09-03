import { useEffect, useState } from "react";

import { PUZZLE_COUNT } from "@/lib/chess/generate";
import type { PuzzleTheme } from "@/lib/chess/puzzles";
import { OpeningStudio } from "./OpeningStudio";
import { PathStudio } from "./PathStudio";
import { PlayStudio } from "./PlayStudio";
import { PuzzleStudio } from "./PuzzleStudio";

type Mode = "path" | "play" | "puzzles" | "openings";

const MODES: { id: Mode; label: string; kicker: string }[] = [
  { id: "path", label: "To 1000", kicker: "01" },
  { id: "play", label: "Play", kicker: "02" },
  { id: "puzzles", label: "Tactics", kicker: "03" },
  { id: "openings", label: "Openings", kicker: "04" },
];

export function ChessApp() {
  const [mode, setMode] = useState<Mode>("path");
  const [puzzleTheme, setPuzzleTheme] = useState<PuzzleTheme | "all">("all");
  const [solvedCount, setSolvedCount] = useState(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("sm-puzzles-solved-v2");
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      setSolvedCount(ids.length);
    } catch {
      setSolvedCount(0);
    }
  }, [mode]);

  return (
    <div className="baize-app min-h-dvh px-4 py-6 sm:px-8 sm:py-8">
      <header className="mx-auto flex max-w-6xl flex-col gap-6 border-b border-brass/25 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-brass">239 → 1000</p>
          <h1 className="font-display text-4xl italic leading-none text-ivory sm:text-5xl">
            Strategic Moves
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ivory/70">
            Coordinates a–h and 1–8 sit on the near edges of the board.
          </p>
        </div>
        <nav aria-label="Training modes" className="flex flex-wrap gap-2">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={mode === item.id ? "mode-tab mode-tab-active" : "mode-tab"}
            >
              <span className="font-mono text-[10px] text-brass">{item.kicker}</span>
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto mt-8 max-w-6xl">
        {mode === "path" ? (
          <PathStudio
            solvedCount={solvedCount}
            puzzleCount={PUZZLE_COUNT}
            onTrain={(theme) => {
              setPuzzleTheme(theme);
              setMode("puzzles");
            }}
            onOpenings={() => setMode("openings")}
            onPlay={() => setMode("play")}
          />
        ) : null}
        {mode === "play" ? <PlayStudio /> : null}
        {mode === "puzzles" ? <PuzzleStudio initialTheme={puzzleTheme} /> : null}
        {mode === "openings" ? <OpeningStudio /> : null}
      </main>
    </div>
  );
}
