# AGENTS

## Project shape
- Static HTML5 Canvas Asteroids clone: `index.html` loads `game.js` as a classic script (no modules, bundler, `package.json`, dependencies, or test/lint tooling). Verify changes manually in a browser.
- Run locally by opening `index.html` directly or `npx serve .` → `http://localhost:3000`.

## Non-obvious wiring
- Canvas size `800x600` is hardcoded twice: `<canvas width height>` in `index.html` and `W`/`H` in `game.js`. Keep them in sync.
- `game.js` is one global-scope `'use strict'` file: `Bullet`, `Asteroid`, `Ship`, `PowerUp`, `Particle`, mutable game state (`ship`, `bullets`, `asteroids`, `particles`, `powerUps`, `score`, `lives`, `level`, `state`, `deadTimer`, `speedTimer`), then `update(dt)` / `draw()` / `requestAnimationFrame(loop)`. `initGame()` runs at load.
- `state` is `'playing' | 'dead' | 'gameover'`; `Space` restarts only in `'gameover'`, and `update()` returns early while dead/gameover. Level advances when `asteroids.length === 0`.
- Input uses physical `e.code` keys with an edge-triggered `justPressed` map drained by `pressed(code)` inside `update()`. Arrow keys and `Space` call `preventDefault()`.
- The playfield is toroidal via `wrap()` for ship, bullets, asteroids, and power-ups; `Particle` does not wrap. `dt` is clamped to `0.05s`.
- Speed power-up: 15% drop chance per destroyed asteroid (max 1 active, `POWERUP_TTL = 10s`). Picking it up sets `speedTimer = 5` (refreshes, does not stack) and doubles only `THRUST` in `Ship.update()` — rotation is unchanged. Timer ticks only in `'playing'` and resets on death, level change, and restart.

## Spec vs. implementation
- `README.md` mentions a shooting-star asteroid type that does not exist in `game.js`. Score values are `POINTS = [0, 100, 50, 20]` by asteroid size 1/2/3 (small/medium/large). Trust `game.js` over the README.
- On-screen text and code comments are in Spanish; keep that consistent.
