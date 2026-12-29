# AGENTS

## Project shape
- Static HTML5 Canvas Asteroids clone: `index.html` loads `game.js` as a classic script (no modules, bundler, `package.json`, dependencies, or test/lint tooling). Verify changes manually in a browser.
- Run locally by opening `index.html` directly or `npx serve .` → `http://localhost:3000`.

## Non-obvious wiring
- Canvas size `800x600` is hardcoded twice: `<canvas width height>` in `index.html` and `W`/`H` in `game.js`. Keep them in sync.
- `game.js` is one global-scope `'use strict'` file: `SKINS` + skin picker wired to `#skins` in `index.html` (persisted in `localStorage` under `asteroids.skin`), `Bullet`, `EnemyBullet`, `Asteroid`, `ShootingStar`, `Ship`, `PowerUp`, `Particle`, mutable game state (`ship`, `bullets`, `enemyBullets`, `asteroids`, `particles`, `powerUps`, `score`, `lives`, `level`, `state`, `deadTimer`, `speedTimer`, `shieldTimer`, `tripleTimer`, `shootingStarTimer`, `enemyFireTimer`), then `update(dt)` / `draw()` / `requestAnimationFrame(loop)`. `initGame()` runs at load.
- `state` is `'playing' | 'dead' | 'gameover'`; `Space` restarts only in `'gameover'`, and `update()` returns early while dead/gameover. Level advances when only shooting stars remain (`asteroids.every(a => a instanceof ShootingStar)`).
- Input uses physical `e.code` keys with an edge-triggered `justPressed` map drained by `pressed(code)` inside `update()`. Arrow keys and `Space` call `preventDefault()`.
- The playfield is toroidal via `wrap()` for ship, bullets, asteroids, and power-ups; `Particle` does not wrap. `dt` is clamped to `0.05s`.
- Power-ups: 15% drop chance per destroyed asteroid (max 1 active, `POWERUP_TTL = 10s`), uniformly chosen from `'speed'`, `'shield'`, `'triple'` via `POWERUP_TYPES`. Speed sets `speedTimer = 5` (refreshes, does not stack) and doubles only `THRUST` in `Ship.update()` — rotation is unchanged. Shield sets `shieldTimer = 5` and blocks `EnemyBullet` hits within `SHIELD_RADIUS` without losing a life; asteroids still kill the ship. Triple sets `tripleTimer = 5` and makes `Ship.tryShoot()` fire 3 parallel bullets. All timers tick only in `'playing'` and reset on death, level change, and restart.
- Asteroids fire `EnemyBullet` shots aimed at the ship via `spawnEnemyFire(dt)` every `ENEMY_FIRE_INTERVAL` seconds (shorter at higher levels); shooting stars do not fire. `enemyBullets` is cleared on death, level change, and restart.

## Spec vs. implementation
- Score values are `POINTS = [0, 100, 50, 20]` by asteroid size 1/2/3 (small/medium/large); shooting stars are worth `SHOOTING_STAR_POINTS = 150`. Trust `game.js` over the README.
- On-screen text and code comments are in Spanish; keep that consistent.
