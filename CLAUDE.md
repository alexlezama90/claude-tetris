# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running

Vanilla HTML/CSS/JS with no dependencies, no build step, no tests and no linter. Serve the folder statically and open it in a browser:

    python3 -m http.server 8000   # then http://localhost:8000
    # or simply: open index.html

To verify a change, load the page and play it. The Playwright MCP tools can drive it: arrow keys, `X` and `Space`, then `P` to pause.

## Architecture

- `index.html` provides the DOM. `game.js` looks elements up by id at load time (`board`, `next-canvas`, `hold-canvas`, `preview-canvas`, `preview-section`, `score`, `lines`, `level`, `combo`, `energy`, `energy-fill`, `energy-hint`, `mode-select`, `mode-desc`, `objective`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`, `ability-menu`, plus every `[data-ability]` button). Renaming an id in one file means renaming it in the other.
- The board size is set in two places: `COLS`/`ROWS`/`BLOCK` in `game.js` and the `width`/`height` attributes on `<canvas id="board">` (300×600 = 10·30 × 20·30). Keep them in sync. The next-piece canvas is 120×120, which assumes a 4×4 grid at 30px (`drawNext`).
- All game state lives in module-level `let` globals declared on one line near the top of `game.js`. `init()` resets them, and the restart button also calls `init()`.
- One number means three things. A piece's type index (1–7) indexes `PIECES` and `COLORS`, and it is also the value stored in the piece's shape cells and in `board` cells. `0` means an empty cell. A new piece type needs an entry at the same index in both `PIECES` and `COLORS`. Index 8 is reserved for the wildcard block (`WILDCARD`, made by the Tint power-up; `PIECES[8]` is `null`), 9–13 are the non-standard pieces (+, U, Y, 1×1, hollow 3×3). `randomPiece()` only draws the 7 standard types (`STANDARD_TYPES`); `nextPiece()` decides what actually comes next (pending power-up, then the 1×1 reward after a 4-line clear, then a 10% chance of a non-standard piece in `EXTRA_TYPES`).
- Power-ups are 1×1 pieces with `type: 0` and a `power` field, not entries in `PIECES`. `lockPiece()` calls `applyPower()` instead of `merge()` for them, and `drawPieceCell` draws their icon.
- Rotation is `rotateCW` (a matrix transpose plus a row reverse) with simple horizontal kicks `[0,-1,1,-2,2]` in `tryRotate`. It is not SRS.
- The game loop is `requestAnimationFrame(loop)`, which builds up `dropAccum` until it reaches `dropInterval`. Locking runs `takeSnapshot → merge/applyPower → clearLines(tspin) → checkObjective → spawn`. `spawn` ends the game if the new piece collides immediately. `clearLines` recomputes level and speed: `max(100, 1000 - (level-1)*90)` ms, with a level up every 10 lines. `loop` must not reschedule itself once `gameOver` is set: `endGame()` can run inside the same frame, where `cancelAnimationFrame` cannot stop it.
- Scoring: `LINE_SCORES[n] * level` (or `TSPIN_SCORES` for a T-spin: last move a rotation + 3 of the T's 4 box corners occupied), ×1.5 for back-to-back Tetris/T-spin, × the consecutive-clear `combo`, plus `PERFECT_CLEAR * level` for an empty board. A soft drop adds 1 point per row and a hard drop adds 2 per row.
- Hold (`holdPiece`, once per piece via `holdUsed`), the energy bar and the five abilities (`ABILITY_FNS`, keys 1–5 in the `E` menu; the menu stops the loop like a pause) all live in `game.js`. "Undo" restores the `snapshot` taken at the start of the last `lockPiece()` (hard drop patches the snapshot's score so the drop bonus is undone too). The "Próximas 5" ability fills `upcoming`, which `spawn` drains before calling `nextPiece()`.
- Game modes are data in `MODES` (goal lines, time limit, survive time, garbage interval, prefill rows, hidden pieces, reversed rotation level). The selected `modeId` survives `init()`. In the Invisibles mode a locked cell is stored as `value + HIDDEN` (100): code that compares colors must go through `base()`, and `drawBlock` skips hidden cells. Garbage rows use `GARBAGE` (index 14, `PIECES[14]` is `null`).

## Conventions

- User-facing text (overlay messages, HTML labels, the README) is in Spanish. `<html lang="es">`.
- `'use strict'`, plain ES6+ in one classic `<script>` with no modules. Keep it dependency-free.

## Known quirk

`togglePause()` shows the overlay when pausing but never hides it on resume (there is no `overlay.classList.add('hidden')`), so the "PAUSA" overlay stays up after you unpause.
