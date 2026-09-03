# Chess App Plan

Build a dark-minimal chess application that supports two-player local play and a random-move AI opponent.

## 1. Design tokens
- Update `src/styles.css` with a dark-minimal palette (slate backgrounds, cyan accents) and chess-specific tokens (light/dark squares, selected square, valid-move indicator).

## 2. Chess engine
- Create `src/lib/chess/engine.ts` with:
  - Board representation (8x8 array, FEN-style starting position).
  - Legal move generation for all pieces including special rules: castling, en passant, pawn promotion.
  - Move validation that prevents leaving the king in check.
  - Game-state helpers: whose turn, check, checkmate, stalemate, draw by insufficient material / repetition / fifty-move rule.

## 3. React state & UI
- Create `src/components/chess/Board.tsx`, `Piece.tsx`, `Square.tsx`, `GameStatus.tsx`, `MoveHistory.tsx`.
- Render an 8x8 board with click-to-select and click-to-move.
- Highlight selected squares, legal moves, last move, and checking king.
- Add controls: reset board, flip board, switch mode (local vs AI), choose promotion piece.

## 4. AI opponent
- Create `src/lib/chess/ai.ts` that returns a random legal move.
- In AI mode, automatically play the AI move after the human move with a short delay.

## 5. Routes
- Replace `src/routes/index.tsx` placeholder with the chess app and proper head metadata.

## 6. Verification
- Check build output and preview the board, moves, castling, promotion, and AI turns.
