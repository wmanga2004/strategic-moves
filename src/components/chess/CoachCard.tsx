import type { CoachNote } from "@/lib/chess/coach";
import { cn } from "@/lib/utils";

export function CoachCard({ note }: { note: CoachNote }) {
  return (
    <article
      className={cn("coach-card", `coach-${note.tone}`)}
      aria-live="polite"
    >
      <p className="font-display text-lg italic leading-snug text-ivory">{note.title}</p>
      <p className="mt-2 text-sm leading-relaxed text-ivory/80">{note.body}</p>
    </article>
  );
}

export function pairedSans(history: string[]): { n: number; white?: string; black?: string }[] {
  const pairs: { n: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    const white = history[i];
    const black = history[i + 1];
    const row: { n: number; white?: string; black?: string } = { n: i / 2 + 1 };
    if (white) row.white = white;
    if (black) row.black = black;
    pairs.push(row);
  }
  return pairs;
}

export function MoveList({ moves }: { moves: string[] }) {
  const pairs = pairedSans(moves);
  if (pairs.length === 0) {
    return <p className="text-sm text-ivory/55">Empty sheet. Your first move starts the lesson.</p>;
  }

  return (
    <ol className="score-list max-h-48 space-y-1 overflow-auto pr-1 font-mono text-[13px] text-ivory/85">
      {pairs.map((row) => (
        <li key={row.n} className="grid grid-cols-[1.6rem_1fr_1fr] gap-2">
          <span className="text-brass/80">{row.n}.</span>
          <span>{row.white ?? ""}</span>
          <span>{row.black ?? ""}</span>
        </li>
      ))}
    </ol>
  );
}
