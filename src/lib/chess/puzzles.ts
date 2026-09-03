import type { Square } from "chess.js";

export type PuzzleTheme = "mate" | "fork" | "pin" | "hanging" | "skewer" | "discovery";

export type Puzzle = {
  id: string;
  title: string;
  theme: PuzzleTheme;
  fen: string;
  side: "w" | "b";
  goal: string;
  hint: string;
  solution: string[];
  acceptMate: boolean;
  highlight: Square[];
};

export const PUZZLES: Puzzle[] = [
  {
    id: "back-rank",
    title: "Back-rank mate",
    theme: "mate",
    fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
    side: "w",
    goal: "Mate in one. The black king is boxed in by its own pawns.",
    hint: "The eighth rank is empty. Your rook can use it.",
    solution: ["Re8#"],
    acceptMate: true,
    highlight: ["e1", "e8"],
  },
  {
    id: "scholars",
    title: "Scholar's mate",
    theme: "mate",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    side: "w",
    goal: "Mate in one against f7 — the weakest square in the opening.",
    hint: "Queen and bishop both eye f7.",
    solution: ["Qxf7#"],
    acceptMate: true,
    highlight: ["f3", "c4", "f7"],
  },
  {
    id: "corridor",
    title: "Queen on the edge",
    theme: "mate",
    fen: "6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1",
    side: "w",
    goal: "Same back-rank idea, this time with the queen.",
    hint: "The queen can reach the eighth rank in one move.",
    solution: ["Qe8#"],
    acceptMate: true,
    highlight: ["e1", "e8"],
  },
  {
    id: "smothered",
    title: "Smothered mate",
    theme: "mate",
    fen: "6rk/6pp/3N4/8/8/8/8/6K1 w - - 0 1",
    side: "w",
    goal: "The king is buried under its own pieces. One knight check ends it.",
    hint: "Knights jump. f7 is the hole.",
    solution: ["Nf7#"],
    acceptMate: true,
    highlight: ["d6", "f7"],
  },
  {
    id: "triple-fork",
    title: "Knight fork",
    theme: "fork",
    fen: "8/2q5/5r2/8/8/2N1k3/8/4K3 w - - 0 1",
    side: "w",
    goal: "One knight move checks the king and attacks queen and rook.",
    hint: "The fork square sits between king, queen, and rook.",
    solution: ["Nd5+"],
    acceptMate: false,
    highlight: ["c3", "d5"],
  },
  {
    id: "royal-fork",
    title: "Fork king and rook",
    theme: "fork",
    fen: "r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1",
    side: "w",
    goal: "Check the king while attacking the rook on a8.",
    hint: "c7 is a classic knight fork square against an uncastled king.",
    solution: ["Nc7+"],
    acceptMate: false,
    highlight: ["d5", "c7"],
  },
  {
    id: "pin-win",
    title: "Pinned knight",
    theme: "pin",
    fen: "4k3/8/8/4n3/8/8/4Q3/4R1K1 w - - 0 1",
    side: "w",
    goal: "The knight cannot step off the e-file. Take it.",
    hint: "The rook pins the knight to the king. Your queen can capture.",
    solution: ["Qxe5"],
    acceptMate: false,
    highlight: ["e2", "e5", "e8"],
  },
  {
    id: "hanging-queen",
    title: "Loose queen",
    theme: "hanging",
    fen: "rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 1 3",
    side: "w",
    goal: "Black brought the queen out too early. Take it.",
    hint: "The knight on f3 already attacks h4.",
    solution: ["Nxh4"],
    acceptMate: false,
    highlight: ["f3", "h4"],
  },
  {
    id: "free-bishop",
    title: "Unprotected bishop",
    theme: "hanging",
    fen: "6k1/5ppp/8/2b5/8/2Q5/5PPP/6K1 w - - 0 1",
    side: "w",
    goal: "If a piece is not defended, you can often take it for free.",
    hint: "Count attackers and defenders on c5. There are no defenders.",
    solution: ["Qxc5"],
    acceptMate: false,
    highlight: ["c3", "c5"],
  },
  {
    id: "skewer-file",
    title: "Skewer on the a-file",
    theme: "skewer",
    fen: "7R/8/8/8/8/6K1/k7/q7 w - - 0 1",
    side: "w",
    goal: "Check the king so the queen behind it falls.",
    hint: "King and queen are lined up. Check from the other end of the file.",
    solution: ["Ra8+"],
    acceptMate: false,
    highlight: ["h8", "a8"],
  },
  {
    id: "discovered-queen",
    title: "Discovered check",
    theme: "discovery",
    fen: "4k3/8/8/2q5/4N3/8/8/4R1K1 w - - 0 1",
    side: "w",
    goal: "Move the knight with tempo and take the queen.",
    hint: "The rook is already pointing at their king. The knight is in the way — and can capture.",
    solution: ["Nxc5+"],
    acceptMate: false,
    highlight: ["e4", "c5"],
  },
  {
    id: "rook-file-mate",
    title: "Rook on the open file",
    theme: "mate",
    fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1",
    side: "w",
    goal: "The black king is trapped in the corner. One rook check on the eighth rank mates.",
    hint: "Slide the rook to the eighth rank. Your king already covers a7 and b7.",
    solution: ["Rh8#"],
    acceptMate: true,
    highlight: ["h1", "h8"],
  },
];

export const THEME_LABEL: Record<PuzzleTheme, string> = {
  mate: "Mate",
  fork: "Fork",
  pin: "Pin",
  hanging: "Hanging piece",
  skewer: "Skewer",
  discovery: "Discovered check",
};
