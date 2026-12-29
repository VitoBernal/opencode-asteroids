'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKINS = [
  {
    id: 'clasica',
    name: 'Clásica',
    stroke: '#fff',
    fill: null,
    flame: 'rgba(255, 130, 0, 0.85)',
    glow: null,
    flameOrigin: -8,
    vertices: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
  },
  {
    id: 'neon',
    name: 'Neón',
    stroke: '#4de2ff',
    fill: 'rgba(77, 226, 255, 0.10)',
    flame: 'rgba(255, 70, 210, 0.9)',
    glow: '#4de2ff',
    flameOrigin: -11,
    vertices: [[22, 0], [-10, -11], [-4, -3], [-14, 0], [-4, 3], [-10, 11]],
  },
  {
    id: 'interceptor',
    name: 'Interceptor',
    stroke: '#ffc44d',
    fill: 'rgba(255, 196, 77, 0.12)',
    flame: 'rgba(255, 100, 30, 0.9)',
    glow: null,
    flameOrigin: -10,
    vertices: [[20, 0], [-6, -6], [-14, -12], [-10, 0], [-14, 12], [-6, 6]],
  },
  {
    id: 'fantasma',
    name: 'Fantasma',
    stroke: '#6bff9e',
    fill: 'rgba(107, 255, 158, 0.08)',
    flame: 'rgba(107, 255, 158, 0.75)',
    glow: '#6bff9e',
    flameOrigin: -11,
    vertices: [[20, 0], [-8, -8], [-13, 0], [-8, 8]],
  },
  {
    id: 'dragon',
    name: 'Dragón',
    stroke: '#ff5a5f',
    fill: 'rgba(255, 90, 95, 0.14)',
    flame: 'rgba(255, 200, 60, 0.9)',
    glow: null,
    flameOrigin: -9,
    vertices: [
      [21, 0], [4, -5], [-5, -13], [-8, -6], [-14, -9],
      [-8, 0], [-14, 9], [-8, 6], [-5, 13], [4, 5],
    ],
  },
];

const SKIN_STORAGE_KEY = 'asteroids.skin';
const skinButtons = new Map();

function loadSkin() {
  let id = null;
  try { id = localStorage.getItem(SKIN_STORAGE_KEY); } catch (_) {}
  return SKINS.find(s => s.id === id) || SKINS[0];
}

let activeSkin = loadSkin();

function syncSkinButtons() {
  for (const [id, button] of skinButtons)
    button.setAttribute('aria-pressed', String(id === activeSkin.id));
}

function setSkin(id) {
  const skin = SKINS.find(s => s.id === id);
  if (!skin) return;
  activeSkin = skin;
  try { localStorage.setItem(SKIN_STORAGE_KEY, skin.id); } catch (_) {}
  syncSkinButtons();
}

function traceShipShape(skin, scale = 1) {
  ctx.beginPath();
  skin.vertices.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x * scale, y * scale);
    else ctx.lineTo(x * scale, y * scale);
  });
  ctx.closePath();
}

function skinPreview(skin) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-18 -14 44 28');
  svg.setAttribute('aria-hidden', 'true');

  const poly = document.createElementNS(ns, 'polygon');
  poly.setAttribute('points', skin.vertices.map(([x, y]) => `${x},${y}`).join(' '));
  poly.setAttribute('fill', skin.fill || 'none');
  poly.setAttribute('stroke', skin.stroke);
  poly.setAttribute('stroke-width', '1.5');
  poly.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(poly);
  return svg;
}

function buildSkinPicker() {
  const bar = document.getElementById('skins');
  if (!bar) return;

  const label = document.createElement('span');
  label.className = 'skins-label';
  label.textContent = 'SKINS:';
  bar.appendChild(label);

  for (const skin of SKINS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.appendChild(skinPreview(skin));
    button.appendChild(document.createTextNode(skin.name));
    button.addEventListener('click', () => {
      setSkin(skin.id);
      button.blur();
    });
    skinButtons.set(skin.id, button);
    bar.appendChild(button);
  }
  syncSkinButtons();
}

buildSkinPicker();

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Proyectil enemigo ─────────────────────────────────────────────────────────
const ENEMY_BULLET_SPEED = 200;
const ENEMY_BULLET_TTL = 4;
const ENEMY_BULLET_RADIUS = 3;
const ENEMY_FIRE_INTERVAL = 3;
const ENEMY_FIRE_SPREAD = 0.12;

class EnemyBullet extends Bullet {
  constructor(x, y, angle) {
    super(x, y, angle);
    this.vx = Math.cos(angle) * ENEMY_BULLET_SPEED;
    this.vy = Math.sin(angle) * ENEMY_BULLET_SPEED;
    this.ttl = ENEMY_BULLET_TTL;
    this.radius = ENEMY_BULLET_RADIUS;
  }

  draw() {
    ctx.fillStyle = '#ff5b5b';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

const SHOOTING_STAR_SPEED = 290;
const SHOOTING_STAR_TTL = 4;
const SHOOTING_STAR_INTERVAL = 6;
const SHOOTING_STAR_POINTS = 150;

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar extends Asteroid {
  constructor() {
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? 0 : W;
    const y = rand(0, H);
    const angle = fromLeft ? rand(-0.55, 0.55) : Math.PI + rand(-0.55, 0.55);

    super(x, y, 1);
    this.radius = 14;
    this.points = SHOOTING_STAR_POINTS;
    this.vx = Math.cos(angle) * SHOOTING_STAR_SPEED;
    this.vy = Math.sin(angle) * SHOOTING_STAR_SPEED;
    this.ttl = SHOOTING_STAR_TTL;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() {
    return [];
  }

  draw() {
    const alpha = Math.max(0, this.ttl / SHOOTING_STAR_TTL);
    const dirX = this.vx / SHOOTING_STAR_SPEED;
    const dirY = this.vy / SHOOTING_STAR_SPEED;
    const TRAIL = 65;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 210, 90, ${(alpha * 0.7).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - dirX * TRAIL, this.y - dirY * TRAIL);
    ctx.stroke();

    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = `rgba(255, 235, 160, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260 * (speedTimer > 0 ? SPEED_MULTIPLIER : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const offsets = tripleTimer > 0 ? [-TRIPLE_OFFSET, 0, TRIPLE_OFFSET] : [0];
    return offsets.map(offset => new Bullet(
      this.x + cos * NOSE - sin * offset,
      this.y + sin * NOSE + cos * offset,
      this.angle
    ));
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = activeSkin;
    const boosted = speedTimer > 0;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Halos de power-ups sin reemplazar la paleta de la skin
    const halos = [];
    if (speedTimer > 0) halos.push(POWERUP_STYLES.speed.color);
    if (tripleTimer > 0) halos.push(POWERUP_STYLES.triple.color);
    halos.forEach((color, i) => {
      ctx.strokeStyle = color;
      ctx.lineWidth   = 3.5 - i;
      ctx.shadowColor = color;
      ctx.shadowBlur  = 10;
      traceShipShape(skin);
      ctx.stroke();
      ctx.shadowBlur  = 0;
    });
    ctx.lineWidth = 1.5;

    if (skin.glow) {
      ctx.shadowColor = skin.glow;
      ctx.shadowBlur  = 8;
    }

    if (skin.fill) {
      traceShipShape(skin);
      ctx.fillStyle = skin.fill;
      ctx.fill();
    }
    ctx.strokeStyle = skin.stroke;
    traceShipShape(skin);
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      const ox = skin.flameOrigin;
      ctx.shadowBlur  = 0;
      ctx.strokeStyle = boosted ? POWERUP_STYLES.speed.color : skin.flame;
      ctx.beginPath();
      ctx.moveTo(ox, -4);
      ctx.lineTo(ox - rand(6, 14), 0);
      ctx.lineTo(ox,  4);
      ctx.stroke();
    }

    if (shieldTimer > 0) {
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(performance.now() / 140);
      ctx.beginPath();
      ctx.arc(0, 0, SHIELD_RADIUS, 0, Math.PI * 2);
      ctx.strokeStyle = POWERUP_STYLES.shield.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}

// ── Power-ups ─────────────────────────────────────────────────────────────────
const SPEED_DURATION = 5;
const SPEED_MULTIPLIER = 2;
const TRIPLE_DURATION = 5;
const TRIPLE_OFFSET = 8;
const SHIELD_DURATION = 5;
const SHIELD_RADIUS = 22;
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_TTL = 10;

const POWERUP_STYLES = {
  speed:  { color: '#4de2ff', glyph: '»' },
  shield: { color: '#6effa8', glyph: '◉' },
  triple: { color: '#ffd166', glyph: '≡' },
};
const POWERUP_TYPES = Object.keys(POWERUP_STYLES);
const randomPowerUpType = () => POWERUP_TYPES[randInt(0, POWERUP_TYPES.length - 1)];

class PowerUp {
  constructor(x, y, type = randomPowerUpType()) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.style = POWERUP_STYLES[type];
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 45);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 10;
    this.ttl = POWERUP_TTL;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    if (this.ttl < 2 && Math.floor(this.ttl * 6) % 2 === 0) return;

    const { color, glyph } = this.style;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(0, this.radius);
    ctx.lineTo(-this.radius, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 0, 1);
    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, enemyBullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let speedTimer;
let shieldTimer;
let tripleTimer;
let shootingStarTimer;
let enemyFireTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnEnemyFire(dt) {
  enemyFireTimer -= dt;
  if (enemyFireTimer > 0) return;
  enemyFireTimer = Math.max(1.2, ENEMY_FIRE_INTERVAL - (level - 1) * 0.25);

  const targets = asteroids.filter(a => !(a instanceof ShootingStar));
  if (targets.length === 0) return;

  const a = targets[randInt(0, targets.length - 1)];
  const angle = Math.atan2(ship.y - a.y, ship.x - a.x) + rand(-ENEMY_FIRE_SPREAD, ENEMY_FIRE_SPREAD);
  enemyBullets.push(new EnemyBullet(
    a.x + Math.cos(angle) * a.radius,
    a.y + Math.sin(angle) * a.radius,
    angle
  ));
}

function applyPowerUp(type) {
  if (type === 'speed') speedTimer = SPEED_DURATION;
  else if (type === 'shield') shieldTimer = SHIELD_DURATION;
  else if (type === 'triple') tripleTimer = TRIPLE_DURATION;
}

function initGame() {
  ship         = new Ship();
  bullets       = [];
  enemyBullets  = [];
  asteroids     = [];
  particles     = [];
  powerUps      = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  speedTimer = 0;
  shieldTimer = 0;
  tripleTimer = 0;
  shootingStarTimer = SHOOTING_STAR_INTERVAL;
  enemyFireTimer = ENEMY_FIRE_INTERVAL;
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets      = [];
  enemyBullets = [];
  particles    = [];
  powerUps     = [];
  speedTimer  = 0;
  shieldTimer = 0;
  tripleTimer = 0;
  shootingStarTimer = SHOOTING_STAR_INTERVAL;
  enemyFireTimer = ENEMY_FIRE_INTERVAL;
  asteroids = asteroids.filter(a => !(a instanceof ShootingStar));
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  speedTimer = 0;
  shieldTimer = 0;
  tripleTimer = 0;
  enemyBullets = [];
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  if (speedTimer > 0) speedTimer = Math.max(0, speedTimer - dt);
  if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
  if (tripleTimer > 0) tripleTimer = Math.max(0, tripleTimer - dt);

  spawnEnemyFire(dt);
  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    if (!asteroids.some(a => a instanceof ShootingStar))
      asteroids.push(new ShootingStar());
    shootingStarTimer = SHOOTING_STAR_INTERVAL;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  enemyBullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  bullets      = bullets.filter(b => !b.dead);
  enemyBullets = enemyBullets.filter(b => !b.dead);
  particles    = particles.filter(p => !p.dead);

  // Recoger power-up
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      applyPowerUp(p.type);
      explode(p.x, p.y, 6);
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points;
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (powerUps.length === 0 && Math.random() < POWERUP_DROP_CHANCE)
          powerUps.push(new PowerUp(a.x, a.y));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs proyectiles enemigos
  for (const b of enemyBullets) {
    if (shieldTimer > 0) {
      if (dist(ship, b) < SHIELD_RADIUS + b.radius) {
        b.dead = true;
        explode(b.x, b.y, 5);
      }
    } else if (ship.invincible <= 0 && dist(ship, b) < ship.radius + b.radius) {
      killShip();
      return;
    }
  }
  enemyBullets = enemyBullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        return;
      }
    }
  }

  // Las estrellas fugaces no impiden avanzar de nivel
  if (asteroids.every(a => a instanceof ShootingStar)) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = activeSkin.stroke;
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  traceShipShape(activeSkin, 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  const activeTimers = [
    ['VELOCIDAD', speedTimer, POWERUP_STYLES.speed.color],
    ['ESCUDO', shieldTimer, POWERUP_STYLES.shield.color],
    ['TRIPLE', tripleTimer, POWERUP_STYLES.triple.color],
  ].filter(([, timer]) => timer > 0);

  ctx.textAlign = 'right';
  activeTimers.forEach(([label, timer, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(`${label} ${timer.toFixed(1)}s`, W - 14, 46 + i * 20);
  });
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  enemyBullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
