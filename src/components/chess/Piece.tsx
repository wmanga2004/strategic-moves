import { useId } from "react";
import type { Color, PieceSymbol } from "chess.js";

import { cn } from "@/lib/utils";

type PieceProps = {
  type: PieceSymbol;
  color: Color;
  className?: string;
};

export function ChessPiece({ type, color, className }: PieceProps) {
  const isWhite = color === "w";
  const gid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 45 45"
      className={cn(
        "h-[82%] w-[82%] drop-shadow-[0_2px_3px_rgba(28,18,10,0.45)]",
        className,
      )}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${gid}-fill`} x1="14" y1="4" x2="34" y2="44" gradientUnits="userSpaceOnUse">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#fff6e8" />
              <stop offset="55%" stopColor="#f0e0c4" />
              <stop offset="100%" stopColor="#d9c4a0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#3a2c24" />
              <stop offset="50%" stopColor="#1a1410" />
              <stop offset="100%" stopColor="#0c0908" />
            </>
          )}
        </linearGradient>
      </defs>
      <g
        fill={`url(#${gid}-fill)`}
        stroke={isWhite ? "#5a3d28" : "#c4a574"}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <PiecePath type={type} />
      </g>
      {type === "n" ? (
        <circle
          cx="17.4"
          cy="16"
          r="1.15"
          fill={isWhite ? "#5a3d28" : "#c4a574"}
        />
      ) : null}
    </svg>
  );
}

function PiecePath({ type }: { type: PieceSymbol }) {
  switch (type) {
    case "k":
      return (
        <>
          <path d="M22.5 11.2V5.2M19.8 7.4h5.4" strokeWidth="1.7" />
          <path d="M22.5 24.8c4.6 0 8.1-3.1 8.1-8.1 0-2.3-3.6-3.4-8.1-3.4s-8.1 1.1-8.1 3.4c0 5 3.5 8.1 8.1 8.1z" />
          <path d="M13.8 27.2c2.5 2.9 5.4 4.1 8.7 4.1s6.2-1.2 8.7-4.1L35 41.8H10z" />
          <path d="M10.5 42h24" />
        </>
      );
    case "q":
      return (
        <>
          <circle cx="9.2" cy="12.8" r="2" />
          <circle cx="16" cy="9.4" r="2" />
          <circle cx="22.5" cy="7.8" r="2" />
          <circle cx="29" cy="9.4" r="2" />
          <circle cx="35.8" cy="12.8" r="2" />
          <path d="M9.2 12.8 14.6 27.6h15.8L35.8 12.8 29 21.6 22.5 11.6 16 21.6z" />
          <path d="M14.2 28.2c2.3 2.5 5 3.5 8.3 3.5s6-1 8.3-3.5L34.2 42H10.8z" />
          <path d="M10.5 42h24" />
        </>
      );
    case "r":
      return (
        <>
          <path d="M10.8 14.2h4.1V9h4.2v5.2h6.8V9h4.2v5.2h4.1v6.2H10.8z" />
          <path d="M13 20.6h19v9.2l-2.1 3.2H15.1z" />
          <path d="M12 33.4h21L34.8 42H10.2z" />
          <path d="M10.5 42h24" />
        </>
      );
    case "b":
      return (
        <>
          <path d="M22.5 9.2c4.9 4.3 8.3 9.5 8.3 14.4 0 5.3-3.6 8.6-8.3 8.6s-8.3-3.3-8.3-8.6c0-4.9 3.4-10.1 8.3-14.4z" />
          <path d="M20.1 20.4h4.8M22.5 17.8v5.4" />
          <path d="M15.2 33.4c2.2 2.2 4.6 3.2 7.3 3.2s5.1-1 7.3-3.2L32.2 42H12.8z" />
          <path d="M10.5 42h24" />
        </>
      );
    case "n":
      return (
        <>
          <path d="M13.2 32.2c1.4-7.4 4.2-12.6 8.4-17.2 1.6-1.8 1.1-5.2-1.4-6.8 4.2.2 8.4 3.6 10 8.2 1.6 4.6 1.2 9.2 3.6 13.2" />
          <path d="M11.6 32.6h20.2L33.6 42H11.2z" />
          <path d="M10.5 42h24" />
        </>
      );
    case "p":
      return (
        <>
          <circle cx="22.5" cy="13.6" r="5.1" />
          <path d="M16.6 21.2c0-2.3 11.8-2.3 11.8 0 0 3.1-2.6 5.6-5.9 6.2-3.3-.6-5.9-3.1-5.9-6.2z" />
          <path d="M14.2 29.2h16.6L33.2 42H11.8z" />
          <path d="M10.5 42h24" />
        </>
      );
  }
}

export const PIECE_LABEL: Record<PieceSymbol, string> = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};
