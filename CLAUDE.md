# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running

Vanilla HTML/CSS/JS with no dependencies, no build step, no tests and no linter. Serve the folder statically and open it in a browser:

    python3 -m http.server 8000   # then http://localhost:8000
    # or simply: open index.html

To verify a change, load the page and play it. The Playwright MCP tools can drive it: arrow keys, `X` and `Space`, then `P` to pause.

## Architecture

- `index.html` provides the DOM. `game.js` looks elements up by id at load time (`board`, `next-canvas`, `score`, `lines`, `level`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`). Renaming an id in one file means renaming it in the other.
- The board size is set in two places: `COLS`/`ROWS`/`BLOCK` in `game.js` and the `width`/`height` attributes on `<canvas id="board">` (300×600 = 10·30 × 20·30). Keep them in sync. The next-piece canvas is 120×120, which assumes a 4×4 grid at 30px (`drawNext`).
- All game state lives in module-level `let` globals declared on one line near the top of `game.js`. `init()` resets them, and the restart button also calls `init()`.
- One number means three things. A piece's type index (1–7) indexes `PIECES` and `COLORS`, and it is also the value stored in the piece's shape cells and in `board` cells. `0` means an empty cell. A new piece type needs an entry at the same index in both `PIECES` and `COLORS`, and `randomPiece()` hardcodes `* 7`.
- Rotation is `rotateCW` (a matrix transpose plus a row reverse) with simple horizontal kicks `[0,-1,1,-2,2]` in `tryRotate`. It is not SRS.
- The game loop is `requestAnimationFrame(loop)`, which builds up `dropAccum` until it reaches `dropInterval`. Locking runs `merge → clearLines → spawn`. `spawn` ends the game if the new piece collides immediately. `clearLines` recomputes level and speed: `max(100, 1000 - (level-1)*90)` ms, with a level up every 10 lines.
- Scoring: `LINE_SCORES[n] * level`, a soft drop adds 1 point per row and a hard drop adds 2 per row.

## Conventions

- User-facing text (overlay messages, HTML labels, the README) is in Spanish. `<html lang="es">`.
- `'use strict'`, plain ES6+ in one classic `<script>` with no modules. Keep it dependency-free.

## Known quirk

`togglePause()` shows the overlay when pausing but never hides it on resume (there is no `overlay.classList.add('hidden')`), so the "PAUSA" overlay stays up after you unpause.
