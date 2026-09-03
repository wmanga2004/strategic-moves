import type { PuzzleTheme } from "@/lib/chess/puzzles";

type PathStudioProps = {
  solvedCount: number;
  puzzleCount: number;
  onTrain: (theme: PuzzleTheme | "all") => void;
  onOpenings: () => void;
  onPlay: () => void;
};

const TECHNIQUES = [
  {
    name: "Checks, captures, threats",
    body: "Every single move, in this order: can I check, can I take something, what did they just attack? You already do this in puzzles (830). Rapid 239 is what happens when you skip it under a clock.",
  },
  {
    name: "Would they take it for free?",
    body: "Before you let go of a piece, look at the square you left and the square you landed on. If their cheapest piece can take yours and you don't recapture, that's how you stay at 239.",
  },
  {
    name: "Castle by move 8",
    body: "King in the center gets forked and mated. Italian and e5 games: Nf3, bishop, castle. Don't hunt pawns on the rim instead.",
  },
  {
    name: "Center first",
    body: "e4 or d4 as White. e5 or d5 as Black. Knights on f3/c3 (f6/c6). If you only remember one geometry, remember the four center squares: d4, e4, d5, e5.",
  },
  {
    name: "Take the free piece",
    body: "At 1000, most games are still decided by someone leaving a queen or rook unprotected. If you can take it and not get mated, take it. Don't get fancy.",
  },
  {
    name: "One opening, not ten",
    body: "White: Italian (e4 Nf3 Bc4) every time they play e5, London if they don't. Black: e5 vs e4, d5 vs d4. Repeat until you can play the first eight moves in your sleep.",
  },
];

const STAGES = [
  {
    rating: "239 → 400",
    title: "Stop hanging pieces",
    theme: "hanging" as const,
    drill: "Do hanging-piece puzzles until the pause is automatic. Play the trainer on Beginner with the coach on. If it stops you, that's a Rapid point you just saved.",
  },
  {
    rating: "400 → 700",
    title: "Mate in one + forks",
    theme: "mate" as const,
    drill: "Back-rank mates, f7/f2, knight forks. After each game, ask: did I look at checks? Fork puzzles next.",
  },
  {
    rating: "700 → 1000",
    title: "Pins, skewers, a real opening",
    theme: "pin" as const,
    drill: "Pins and skewers plus the Italian / e5 / d5 lines. Games get longer. Still scan hanging pieces first — that leak never fully dies.",
  },
];

export function PathStudio({ solvedCount, puzzleCount, onTrain, onOpenings, onPlay }: PathStudioProps) {
  const percent = Math.min(100, Math.round((solvedCount / 400) * 100));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_20rem]">
      <div className="space-y-8">
        <section>
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">Road to 1000</p>
          <h2 className="font-display text-3xl italic text-ivory">How you actually get there</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ivory/75">
            You don't need more openings. You need the puzzle scan inside Rapid games, plus one
            White setup and one Black reply. Four thousand tactics in this app are weighted toward
            hanging pieces, mates, and forks — the stuff that moves a 239 to 1000.
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-ivory/10">
            <div className="h-full bg-brass" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 font-mono text-xs text-ivory/60">
            {solvedCount} tactics solved · first 400 is a serious dent in the climb
          </p>
        </section>

        <ol className="space-y-4">
          {STAGES.map((stage) => (
            <li key={stage.rating} className="coach-card">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-brass">
                {stage.rating}
              </p>
              <h3 className="font-display text-xl italic text-ivory">{stage.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ivory/75">{stage.drill}</p>
              <button type="button" className="chip chip-active mt-3" onClick={() => onTrain(stage.theme)}>
                Train this
              </button>
            </li>
          ))}
        </ol>

        <section className="space-y-3">
          <h3 className="font-display text-2xl italic text-ivory">Techniques that move the number</h3>
          {TECHNIQUES.map((item) => (
            <article key={item.name} className="coach-card">
              <p className="font-display text-lg italic text-ivory">{item.name}</p>
              <p className="mt-2 text-sm leading-relaxed text-ivory/75">{item.body}</p>
            </article>
          ))}
        </section>
      </div>

      <aside className="space-y-4">
        <div className="coach-card">
          <p className="text-[11px] uppercase tracking-[0.22em] text-brass">This week</p>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-ivory/80">
            <li>20 hanging-piece puzzles (slow).</li>
            <li>One Italian line from memory.</li>
            <li>Two trainer games, Beginner, coach on. Take back every hang.</li>
            <li>Only then play Chess.com Rapid — same scan, no rush.</li>
          </ol>
        </div>
        <button type="button" className="chip chip-active w-full" onClick={() => onTrain("hanging")}>
          Start hanging-piece set
        </button>
        <button type="button" className="chip w-full" onClick={() => onTrain("all")}>
          Open all {puzzleCount.toLocaleString()} puzzles
        </button>
        <button type="button" className="chip w-full" onClick={onOpenings}>
          1000-level openings
        </button>
        <button type="button" className="chip w-full" onClick={onPlay}>
          Play a slow game
        </button>
      </aside>
    </div>
  );
}
