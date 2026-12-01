// VOIDBLOOM — the arena: the player ship, the thorn kinds, waves, scoring
// and collisions. Nothing here draws; render.js owns every pixel.
import { CFG } from './config.js';
import { angle, chance, intRange, mulberry32, pick, range } from './random.js';

export const KIND_COLOR = {
  drifter: '#ff4fd8',
  dart: '#ff9a3d',
  splitter: '#37e6ff',
  shard: '#ffe14d',
  weaver: '#b678ff',
};

/** A fresh arena. `seed` fixes the starfield and every spawn the autopilot sees. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * CFG.W,
      y: rng() * CFG.H,
      r: range(rng, 0.6, 2.1),
      phase: rng() * Math.PI * 2,
      speed: range(rng, 0.4, 1.6),
    });
  }
  const state = {
    seed,
    rng,
    time: 0,
    screen: 'title',
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    lives: CFG.START_LIVES,
    wave: 0,
    waveState: 'idle',
    waveTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    enemies: [],
    bullets: [],
    ebullets: [],
    particles: [],
    pickups: [],
    floats: [],
    shake: 0,
    kills: 0,
    over: false,
    overStats: null,
    stars,
    player: {
      x: CFG.W / 2,
      y: CFG.H / 2 + 60,
      vx: 0,
      vy: 0,
      aim: -Math.PI / 2,
      fireCd: 0,
      dashCd: 0,
      dashTime: 0,
      dashX: 0,
      dashY: 0,
      invuln: 0,
      rapid: 0,
      alive: true,
    },
  };
  return state;
}

/** Begin a run from the title screen: reset the ship, the score and wave 1. */
export function startRun(state) {
  state.score = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.lives = CFG.START_LIVES;
  state.wave = 0;
  state.kills = 0;
  state.over = false;
  state.overStats = null;
  state.enemies = [];
  state.bullets = [];
  state.ebullets = [];
  state.particles = [];
  state.pickups = [];
  state.floats = [];
  const p = state.player;
  p.x = CFG.W / 2;
  p.y = CFG.H / 2 + 60;
  p.vx = 0;
  p.vy = 0;
  p.aim = -Math.PI / 2;
  p.fireCd = 0;
  p.dashCd = 0;
  p.dashTime = 0;
  p.invuln = CFG.RESPAWN_INVULN;
  p.rapid = 0;
  p.alive = true;
  state.screen = 'play';
  nextWave(state);
}

/** Queue wave `n`'s thorns: more of them, and meaner kinds, as waves climb. */
export function nextWave(state) {
  const n = state.wave + 1;
  state.wave = n;
  state.waveState = 'intro';
  state.waveTimer = CFG.WAVE_BANNER_TIME;
  const queue = [];
  const drifters = 4 + n;
  const darts = Math.max(0, n - 1) * 2;
  const splitters = Math.max(0, n - 2);
  const weavers = Math.max(0, n - 3);
  for (let i = 0; i < drifters; i += 1) queue.push('drifter');
  for (let i = 0; i < darts; i += 1) queue.push('dart');
  for (let i = 0; i < splitters; i += 1) queue.push('splitter');
  for (let i = 0; i < weavers; i += 1) queue.push('weaver');
  // Shuffle the queue so no two waves open the same way.
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(state.rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  state.spawnQueue = queue;
  state.spawnTimer = 0.4;
}

/** Pick a spawn point on an arena edge, far from the player. */
function spawnPoint(state) {
  const p = state.player;
  for (let tries = 0; tries < 12; tries += 1) {
    const edge = intRange(state.rng, 0, 3);
    let x;
    let y;
    if (edge === 0) {
      x = range(state.rng, 40, CFG.W - 40);
      y = CFG.HUD_H + 24;
    } else if (edge === 1) {
      x = range(state.rng, 40, CFG.W - 40);
      y = CFG.H - 24;
    } else if (edge === 2) {
      x = 40;
      y = range(state.rng, CFG.HUD_H + 24, CFG.H - 24);
    } else {
      x = CFG.W - 40;
      y = range(state.rng, CFG.HUD_H + 24, CFG.H - 24);
    }
    if (Math.hypot(x - p.x, y - p.y) > 260) return { x, y };
  }
  return { x: 60, y: CFG.HUD_H + 40 };
}

function spawnEnemy(state, kind) {
  const at = spawnPoint(state);
  const speedScale = 1 + Math.min(0.9, (state.wave - 1) * 0.06);
  const e = {
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    r: CFG.RADIUS[kind],
    hp: kind === 'splitter' ? 3 : kind === 'weaver' ? 3 : kind === 'dart' ? 1 : kind === 'shard' ? 1 : 2,
    speed: CFG.SPEED[kind] * speedScale,
    angle: angle(state.rng),
    spin: range(state.rng, -1.6, 1.6),
    t: 0,
    fireCd: range(state.rng, 1.2, 2.4),
    charge: 0,
    state: 'roam',
  };
  state.enemies.push(e);
}

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = angle(state.rng);
    const s = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(state.rng, 0.3, 0.7),
      maxLife: 0.7,
      size: range(state.rng, 2, 5),
      color,
    });
  }
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function dropPickup(state, x, y, kind, forced) {
  if (!forced && !chance(state.rng, kind === 'heart' ? CFG.HEART_DROP_CHANCE : CFG.STAR_DROP_CHANCE)) return;
  state.pickups.push({
    kind,
    x,
    y,
    vx: range(state.rng, -30, 30),
    vy: range(state.rng, -30, 30),
    t: 0,
    life: 9,
  });
}

/** Pay for a kill: base points times the combo, plus a brave bonus up close. */
function awardKill(state, e) {
  const brave = Math.hypot(e.x - state.player.x, e.y - state.player.y) < CFG.BRAVE_RANGE;
  const mult = Math.min(state.combo, CFG.COMBO_MAX) || 1;
  const base = CFG.SCORE[e.kind];
  const points = Math.round(base * mult * (brave ? 1 + CFG.BRAVE_BONUS : 1));
  state.score += points;
  state.combo = Math.min(state.combo + 1, CFG.COMBO_MAX);
  state.comboTimer = CFG.COMBO_WINDOW;
  state.kills += 1;
  addFloat(state, e.x, e.y - 14, `+${points}${brave ? ' BRAVE' : ''}`, brave ? '#ffe14d' : '#ffffff');
}

function killEnemy(state, e, award) {
  e.hp = 0;
  burst(state, e.x, e.y, KIND_COLOR[e.kind], e.kind === 'splitter' ? 26 : 16, 260);
  if (award) awardKill(state, e);
  if (e.kind === 'splitter') {
    for (let i = 0; i < 3; i += 1) {
      const a = angle(state.rng);
      state.enemies.push({
        kind: 'shard',
        x: e.x + Math.cos(a) * 18,
        y: e.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 200,
        vy: Math.sin(a) * 200,
        r: CFG.RADIUS.shard,
        hp: 1,
        speed: CFG.SPEED.shard,
        angle: a,
        spin: range(state.rng, -3, 3),
        t: 0,
        fireCd: 0,
        charge: 0,
        state: 'roam',
      });
    }
  }
  if (e.kind === 'weaver') dropPickup(state, e.x, e.y, 'heart');
  if (e.kind === 'splitter') dropPickup(state, e.x, e.y, 'star');
  if (chance(state.rng, 0.22)) {
    state.pickups.push({
      kind: 'pollen',
      x: e.x,
      y: e.y,
      vx: range(state.rng, -40, 40),
      vy: range(state.rng, -40, 40),
      t: 0,
      life: 8,
    });
  }
}

/** The shared end of a run, whether a thorn or the screenshot stager calls it. */
export function finishRun(state) {
  state.over = true;
  state.screen = 'over';
  state.overStats = {
    score: state.score,
    wave: state.wave,
    kills: state.kills,
  };
  if (state.score > state.best) state.best = state.score;
  burst(state, state.player.x, state.player.y, '#7df9ff', 60, 420);
  state.shake = 14;
}

function hurtPlayer(state) {
  const p = state.player;
  if (p.invuln > 0 || p.dashTime > 0 || !p.alive) return;
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 12;
  burst(state, p.x, p.y, '#ff5d7a', 30, 320);
  if (state.lives <= 0) {
    p.alive = false;
    finishRun(state);
    return;
  }
  p.invuln = CFG.RESPAWN_INVULN;
  p.x = CFG.W / 2;
  p.y = CFG.H / 2 + 60;
  p.vx = 0;
  p.vy = 0;
}

function fireBullet(state) {
  const p = state.player;
  const spread = p.rapid > 0 ? 0 : 0;
  state.bullets.push({
    x: p.x + Math.cos(p.aim) * 20,
    y: p.y + Math.sin(p.aim) * 20,
    vx: Math.cos(p.aim + spread) * CFG.BULLET_SPEED,
    vy: Math.sin(p.aim + spread) * CFG.BULLET_SPEED,
    life: CFG.BULLET_LIFE,
  });
}

function updatePlayer(state, input, dt) {
  const p = state.player;
  if (!p.alive) return;
  const mv = { x: 0, y: 0 };
  if (input.keys) {
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mv.x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mv.x += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) mv.y -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) mv.y += 1;
  } else if (input.mx !== undefined) {
    mv.x = input.mx;
    mv.y = input.my;
  }
  const len = Math.hypot(mv.x, mv.y);
  if (len > 0) {
    mv.x /= len;
    mv.y /= len;
  }
  p.aim = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

  // Dash: a burst of speed and a blink of invulnerability.
  p.dashCd = Math.max(0, p.dashCd - dt);
  const wantDash = (input.pressed && (input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight') || input.pressed.has('DashMouse'))) || input.dash;
  if (wantDash && p.dashCd <= 0 && p.dashTime <= 0 && len > 0) {
    p.dashTime = CFG.DASH_TIME;
    p.dashCd = CFG.DASH_COOLDOWN;
    p.dashX = mv.x;
    p.dashY = mv.y;
    p.invuln = Math.max(p.invuln, CFG.DASH_TIME + 0.05);
  }
  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.vx = p.dashX * CFG.DASH_SPEED;
    p.vy = p.dashY * CFG.DASH_SPEED;
  } else {
    p.vx += mv.x * CFG.PLAYER_ACCEL * dt;
    p.vy += mv.y * CFG.PLAYER_ACCEL * dt;
    const f = Math.exp(-CFG.PLAYER_FRICTION * dt);
    p.vx *= f;
    p.vy *= f;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > CFG.PLAYER_MAX_SPEED) {
      p.vx = (p.vx / sp) * CFG.PLAYER_MAX_SPEED;
      p.vy = (p.vy / sp) * CFG.PLAYER_MAX_SPEED;
    }
  }
  p.x = Math.max(24, Math.min(CFG.W - 24, p.x + p.vx * dt));
  p.y = Math.max(CFG.HUD_H + 24, Math.min(CFG.H - 24, p.y + p.vy * dt));
  p.invuln = Math.max(0, p.invuln - dt);
  p.rapid = Math.max(0, p.rapid - dt);

  const firing = input.mouseDown || (input.keys && input.keys.has('Space')) || input.fire;
  p.fireCd -= dt;
  if (firing && p.fireCd <= 0) {
    fireBullet(state);
    p.fireCd = p.rapid > 0 ? CFG.FIRE_INTERVAL * 0.45 : CFG.FIRE_INTERVAL;
  }
}

function updateEnemies(state, dt) {
  const p = state.player;
  for (const e of state.enemies) {
    e.t += dt;
    e.angle += e.spin * dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (e.kind === 'drifter') {
      e.vx += (dx / d) * e.speed * dt * 2.2;
      e.vy += (dy / d) * e.speed * dt * 2.2;
    } else if (e.kind === 'dart') {
      if (e.state === 'roam') {
        e.vx += (dx / d) * e.speed * dt * 1.4;
        e.vy += (dy / d) * e.speed * dt * 1.4;
        e.charge += dt;
        if (e.charge > 1.6 && d < 320) {
          e.state = 'aim';
          e.charge = 0;
        }
      } else if (e.state === 'aim') {
        e.charge += dt;
        e.vx *= 0.9;
        e.vy *= 0.9;
        if (e.charge > 0.45) {
          e.state = 'charge';
          e.vx = (dx / d) * 520;
          e.vy = (dy / d) * 520;
          e.charge = 0;
        }
      } else {
        e.charge += dt;
        if (e.charge > 0.55) {
          e.state = 'roam';
          e.charge = 0;
        }
      }
    } else if (e.kind === 'splitter') {
      const wob = Math.sin(e.t * 1.7) * 0.6;
      e.vx += ((dx / d) * Math.cos(wob) - (dy / d) * Math.sin(wob)) * e.speed * dt * 1.6;
      e.vy += ((dx / d) * Math.sin(wob) + (dy / d) * Math.cos(wob)) * e.speed * dt * 1.6;
    } else if (e.kind === 'shard') {
      e.vx += (dx / d) * e.speed * dt * 1.2;
      e.vy += (dy / d) * e.speed * dt * 1.2;
    } else if (e.kind === 'weaver') {
      const wob = Math.sin(e.t * 2.4);
      e.vx += (dx / d) * e.speed * dt * 1.2 + -dy * wob * dt * 0.5;
      e.vy += (dy / d) * e.speed * dt * 1.2 + dx * wob * dt * 0.5;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && d < 560 && p.alive) {
        e.fireCd = CFG.WEAVER_FIRE_INTERVAL * range(state.rng, 0.85, 1.2);
        state.ebullets.push({
          x: e.x,
          y: e.y,
          vx: (dx / d) * CFG.ENEMY_BULLET_SPEED,
          vy: (dy / d) * CFG.ENEMY_BULLET_SPEED,
          life: 5,
          r: 7,
        });
      }
    }
    const esp = Math.hypot(e.vx, e.vy);
    const cap = e.kind === 'dart' && e.state === 'charge' ? 560 : e.speed * 1.9;
    if (esp > cap) {
      e.vx = (e.vx / esp) * cap;
      e.vy = (e.vy / esp) * cap;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < 20 || e.x > CFG.W - 20) e.vx *= -0.6;
    if (e.y < CFG.HUD_H + 16 || e.y > CFG.H - 20) e.vy *= -0.6;
    e.x = Math.max(16, Math.min(CFG.W - 16, e.x));
    e.y = Math.max(CFG.HUD_H + 12, Math.min(CFG.H - 16, e.y));
  }
}

function updateBullets(state, dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bullets = state.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < CFG.W + 20 && b.y > CFG.HUD_H - 20 && b.y < CFG.H + 20);
  for (const b of state.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.ebullets = state.ebullets.filter((b) => b.life > 0 && b.x > -20 && b.x < CFG.W + 20 && b.y > 0 && b.y < CFG.H + 20);
}

function collide(state) {
  const p = state.player;
  // Player bullets vs thorns.
  for (const b of state.bullets) {
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.r + CFG.BULLET_RADIUS) {
        b.life = 0;
        e.hp -= 1;
        burst(state, b.x, b.y, '#9ff3ff', 4, 140);
        if (e.hp <= 0) killEnemy(state, e, true);
        break;
      }
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  state.bullets = state.bullets.filter((b) => b.life > 0);
  if (!p.alive) return;
  // Thorns vs the ship.
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < e.r + CFG.PLAYER_RADIUS - 2) {
      killEnemy(state, e, false);
      state.enemies = state.enemies.filter((x) => x.hp > 0);
      hurtPlayer(state);
      if (!p.alive) return;
      break;
    }
  }
  // Enemy orbs vs the ship.
  for (const b of state.ebullets) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < b.r + CFG.PLAYER_RADIUS - 2) {
      b.life = 0;
      hurtPlayer(state);
      if (!p.alive) return;
      break;
    }
  }
  state.ebullets = state.ebullets.filter((b) => b.life > 0);
  // Pickups: magnet in, then collect.
  for (const pk of state.pickups) {
    const d = Math.hypot(pk.x - p.x, pk.y - p.y) || 1;
    if (d < CFG.PICKUP_MAGNET_RANGE) {
      pk.vx += ((p.x - pk.x) / d) * 900 * 0.016;
      pk.vy += ((p.y - pk.y) / d) * 900 * 0.016;
    }
    if (d < CFG.PICKUP_COLLECT_RANGE) {
      pk.life = 0;
      if (pk.kind === 'pollen') {
        state.score += CFG.POLLEN_SCORE;
        addFloat(state, pk.x, pk.y - 10, `+${CFG.POLLEN_SCORE}`, '#ffe14d');
      } else if (pk.kind === 'heart') {
        state.lives = Math.min(CFG.MAX_LIVES, state.lives + 1);
        addFloat(state, pk.x, pk.y - 10, '+1 SHIP', '#ff7aa8');
      } else if (pk.kind === 'star') {
        p.rapid = CFG.RAPID_TIME;
        addFloat(state, pk.x, pk.y - 10, 'RAPID FIRE', '#7df9ff');
      }
    }
  }
  state.pickups = state.pickups.filter((pk) => pk.life > 0);
}

function updateFx(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const pk of state.pickups) {
    pk.t += dt;
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    pk.vx *= 0.98;
    pk.vy *= 0.98;
    pk.life -= dt;
  }
  state.shake = Math.max(0, state.shake - dt * 34);
}

/** One fixed step of the live game. `input` is the keyboard/mouse object. */
export function stepWorld(state, input, dt) {
  state.time += dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.screen !== 'play' || state.over) {
    updateFx(state, dt);
    return;
  }
  if (state.waveState === 'intro') {
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) state.waveState = 'fight';
  } else if (state.waveState === 'fight') {
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state, state.spawnQueue.shift());
        const interval = Math.max(
          CFG.SPAWN_INTERVAL_MIN,
          CFG.SPAWN_INTERVAL_BASE - state.wave * 0.05,
        );
        state.spawnTimer = interval;
      }
    } else if (state.enemies.length === 0) {
      state.waveState = 'clear';
      state.waveTimer = 1.6;
      const bonus = CFG.WAVE_CLEAR_BONUS + state.wave * 50;
      state.score += bonus;
      addFloat(state, CFG.W / 2, CFG.H / 2 - 40, `WAVE BONUS +${bonus}`, '#7df9ff');
    }
  } else if (state.waveState === 'clear') {
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) nextWave(state);
  }
  updatePlayer(state, input, dt);
  updateEnemies(state, dt);
  updateBullets(state, dt);
  collide(state);
  updateFx(state, dt);
}
