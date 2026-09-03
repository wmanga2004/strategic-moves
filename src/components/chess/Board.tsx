import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

import { cn } from "@/lib/utils";
import { ChessPiece, PIECE_LABEL } from "./Piece";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;
const PROMOTIONS: PieceSymbol[] = ["q", "r", "b", "n"];

export type LastMove = { from: Square; to: Square };

type BoardProps = {
  fen: string;
  orientation: Color;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: LastMove | null;
  hint: LastMove | null;
  marked: Square[];
  onSquareClick: (square: Square) => void;
  disabled?: boolean;
  promotion: { from: Square; to: Square; color: Color } | null;
  onPromote: (piece: PieceSymbol) => void;
  onCancelPromotion: () => void;
};

function squareAt(fileIndex: number, rankIndex: number): Square {
  return `${FILES[fileIndex]}${RANKS[rankIndex]}` as Square;
}

export function Board({
  fen,
  orientation,
  selected,
  legalTargets,
  lastMove,
  hint,
  marked,
  onSquareClick,
  disabled = false,
  promotion,
  onPromote,
  onCancelPromotion,
}: BoardProps) {
  const chess = new Chess(fen);
  const files = orientation === "w" ? [...FILES] : [...FILES].reverse();
  const ranks = orientation === "w" ? [...RANKS].reverse() : [...RANKS];
  const checkSquare = chess.isCheck()
    ? chess.findPiece({ type: "k", color: chess.turn() })[0]
    : undefined;

  return (
    <div className="relative mx-auto w-full max-w-[min(92vw,36rem)]">
      <div className="board-frame">
        <div className="board-felt">
          <div
            className="board-grid grid aspect-square w-full grid-cols-8 overflow-hidden"
            role="grid"
            aria-label="Chessboard"
          >
          {ranks.flatMap((rank, rankOffset) =>
            files.map((file, fileOffset) => {
              const square = squareAt(
                FILES.indexOf(file),
                RANKS.indexOf(rank),
              );
              const piece = chess.get(square);
              const isDark = (fileOffset + rankOffset) % 2 === 1;
              const isLegal = legalTargets.includes(square);
              const isCapture = isLegal && Boolean(piece);
              const label = piece
                ? `${piece.color === "w" ? "white" : "black"} ${PIECE_LABEL[piece.type]} on ${square}`
                : `${square} empty`;

              return (
                <button
                  key={square}
                  type="button"
                  role="gridcell"
                  aria-label={label}
                  aria-pressed={selected === square}
                  disabled={disabled && !promotion}
                  onClick={() => {
                    if (promotion) {
                      onCancelPromotion();
                      return;
                    }
                    onSquareClick(square);
                  }}
                  className={cn(
                    "square-wood relative aspect-square min-h-11 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-inset",
                    isDark ? "square-wood-dark" : "square-wood-light",
                    selected === square && "square-selected",
                    lastMove &&
                      (lastMove.from === square || lastMove.to === square) &&
                      "square-last",
                    hint && (hint.from === square || hint.to === square) && "square-hint",
                    marked.includes(square) && "square-marked",
                    checkSquare === square && "square-check",
                  )}
                >
                  {rank === ranks[ranks.length - 1] ? (
                    <span className="square-coord square-coord-file">{file}</span>
                  ) : null}
                  {file === files[0] ? (
                    <span className="square-coord square-coord-rank">{rank}</span>
                  ) : null}
                  {piece ? (
                    <span className="relative z-[3] flex h-full w-full items-center justify-center">
                      <ChessPiece type={piece.type} color={piece.color} />
                    </span>
                  ) : null}

                  {isLegal && !piece ? (
                    <span className="legal-dot" />
                  ) : null}
                  {isCapture ? <span className="legal-ring" /> : null}

                  {promotion && promotion.to === square ? (
                    <div
                      className="absolute inset-0 z-20 flex flex-col bg-baize/92"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {PROMOTIONS.map((type) => (
                        <button
                          key={type}
                          type="button"
                          className="flex min-h-11 flex-1 items-center justify-center hover:bg-brass/20"
                          aria-label={`Promote to ${PIECE_LABEL[type]}`}
                          onClick={() => onPromote(type)}
                        >
                          <ChessPiece type={type} color={promotion.color} className="h-8 w-8" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </button>
              );
            }),
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function isPromotionMove(fen: string, from: Square, to: Square): boolean {
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece || piece.type !== "p") return false;
  const rank = to[1];
  return (piece.color === "w" && rank === "8") || (piece.color === "b" && rank === "1");
}
