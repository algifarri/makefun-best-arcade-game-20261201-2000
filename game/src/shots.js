// VOIDBLOOM — the staged screenshot scenes behind ?shot=. Each scene plays
// the real rules forward from a fresh reef for a fixed number of steps,
// steered by a simple autopilot (chase the nearest thorn, fire at it, dash
// away when one closes in), so every frame is what a short game really looks
// like and the same seed always gives the same frame.
import { CFG } from './config.js';
import { createWorld, finishRun, startRun, stepWorld } from './world.js';

const STEP = 1 / 60;

/** The autopilot's input for this step: move at the nearest thorn, aim, fire. */
function autopilot(state) {
  const p = state.player;
  let target = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) {
      bestD = d;
      target = e;
    }
  }
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: p.x,
    mouseY: p.y - 100,
    mouseDown: false,
    mousePressed: false,
    mx: 0,
    my: 0,
    fire: false,
    dash: false,
  };
  if (!target) {
    input.mx = 0;
    input.my = -0.4;
    return input;
  }
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  // Lead the target: aim where it will be when the bullet arrives, so a
  // fast shard cannot simply outrun a stream of unaimed shots.
  const flight = d / CFG.BULLET_SPEED;
  input.mouseX = target.x + target.vx * flight;
  input.mouseY = target.y + target.vy * flight;
  input.fire = true;
  input.mouseDown = true;
  if (d < 90) {
    // Too close: back away, and dash clear when the cooldown allows.
    input.mx = -dx / d;
    input.my = -dy / d;
    if (p.dashCd <= 0) input.dash = true;
  } else if (d > 260) {
    input.mx = dx / d;
    input.my = dy / d;
  } else {
    // Strafe: hold the firing line at a healthy range.
    input.mx = -dy / d;
    input.my = dx / d;
  }
  return input;
}

function simulate(state, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, autopilot(state), STEP);
    if (state.over) break;
  }
}

/**
 * Set `state` to the named scene and return it.
 * Scenes: title (the reef behind the title screen), cover (wave 2-3, the
 * ship mid-fight with a combo running), wave (a later wave, dense with
 * thorns), end (a real game over with a final score).
 */
export function stageShot(name, seed) {
  const state = createWorld(seed);
  try {
    state.best = Number(window.localStorage.getItem('voidbloom-best') || 0);
  } catch {
    state.best = 0;
  }
  if (name === 'title') {
    state.screen = 'title';
    state.wave = 1;
    return state;
  }
  startRun(state);
  if (name === 'cover') {
    simulate(state, 30);
    return state;
  }
  if (name === 'wave') {
    simulate(state, 55);
    return state;
  }
  if (name === 'end') {
    simulate(state, 14);
    // A real death ends the run: one ship left, a thorn on top of it.
    state.lives = 1;
    state.player.invuln = 0;
    state.player.x = CFG.W / 2;
    state.player.y = CFG.H / 2;
    state.enemies.push({
      kind: 'drifter',
      x: CFG.W / 2,
      y: CFG.H / 2,
      vx: 0,
      vy: 0,
      r: CFG.RADIUS.drifter,
      hp: 2,
      speed: 0,
      angle: 0,
      spin: 0,
      t: 0,
      fireCd: 0,
      charge: 0,
      state: 'roam',
    });
    simulate(state, 0.5);
    if (!state.over) finishRun(state);
    return state;
  }
  return state;
}
