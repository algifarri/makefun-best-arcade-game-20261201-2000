// VOIDBLOOM — the boot: the canvas, the frame loop, and the screens.
// ?shot=title|cover|wave|end stages a screenshot scene and freezes the
// simulation, so the frame the browser paints is the staged one; without it
// the game plays live from the title screen.
import { CFG } from './config.js';
import { createAudio } from './audio.js';
import { createInput, endFrame, keyPressed } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, startRun, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.W;
canvas.height = CFG.H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const audio = createAudio();
const input = createInput(canvas);

let state;
let frozen = false;
let paused = false;
if (shotName) {
  state = stageShot(shotName, seed);
  frozen = true;
} else {
  state = createWorld(seed);
  try {
    state.best = Number(window.localStorage.getItem('voidbloom-best') || 0);
  } catch {
    state.best = 0;
  }
  state.screen = 'title';
  state.wave = 1;
}

function saveBest() {
  try {
    window.localStorage.setItem('voidbloom-best', String(state.best));
  } catch {
    /* the best score is a nicety, never a reason to fail */
  }
}

function startFromTitle() {
  audio.ensure();
  startRun(state);
  audio.wave();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (!frozen) {
    if (keyPressed(input, 'Enter', 'NumpadEnter') && state.screen === 'title') startFromTitle();
    if (input.mousePressed && state.screen === 'title') startFromTitle();
    if (keyPressed(input, 'KeyR') && (state.screen === 'over' || state.screen === 'play')) {
      startRun(state);
      audio.wave();
    }
    if (keyPressed(input, 'KeyP', 'Escape') && state.screen === 'play') paused = !paused;
    if (keyPressed(input, 'KeyM')) {
      const muted = audio.toggleMute();
      if (!muted) audio.ensure();
    }
    if (!paused && state.screen === 'play') {
      const wasOver = state.over;
      const wasWaveState = state.waveState;
      stepWorld(state, input, dt);
      if (state.over && !wasOver) {
        audio.over();
        saveBest();
      } else if (state.waveState === 'intro' && wasWaveState === 'clear') {
        audio.wave();
      }
    }
    endFrame(input);
  }

  drawWorld(ctx, state, t, paused && !frozen);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
