// Lullock's entry point: build the session, wire the loop, freeze for ?shot= renders.
import { createSession, stepSession, applyShot, notchSlot } from './puzzle.js';
import { makeRng } from './rng.js';
import { paletteFor } from './palette.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, startMusic, applyQuiet, setMuted, isMuted, swellForSettle } from './audio.js';
import { quietFor } from './dimming.js';
import { ROT_MAX } from './config.js';

const canvas = document.getElementById('scene');
if (!canvas) throw new Error('Lullock: canvas #scene is missing');
const ctx = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') ?? '1';
const rng = makeRng(seed);

const state = createSession(seed);
let started = false;
let lastT = 0;
let clock = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280 * dpr;
  canvas.height = 720 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
}
resize();
window.addEventListener('resize', resize);

const input = attachInput(state, canvas, {
  start: () => begin(),
  mute: () => setMuted(!isMuted()),
  restart: () => restart(),
  revise: () => { state.hint = false; },
});

function begin() {
  if (shot || started) return;
  started = true;
  state.phase = 'play';
  ensureAudio();
  startMusic();
  applyQuiet(state.settled.size);
}

function restart() {
  if (shot) return;
  state.phase = 'title';
  state.angle = 0;
  state.vel = 0;
  state.settled.clear();
  state.dwell = 0;
  state.dwellSlot = -1;
  state.elapsed = 0;
  state.breathT = 0;
  state.frozen = false;
  state.hint = true;
  started = false;
  applyQuiet(0);
}

export function frame(now) {
  const dt = lastT === 0 ? 1 / 60 : Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  clock += dt;

  input.tick(dt);
  if (state.rotatingCheck === undefined) state.rotatingCheck = true;
  const settledBefore = state.settled.size;
  stepSession(state, dt, input.rotating);
  if (state.vel > ROT_MAX) state.vel = ROT_MAX;
  if (state.settled.size !== settledBefore) {
    applyQuiet(state.settled.size);
    swellForSettle();
  }

  const pal = paletteFor(state.settled.size);
  render(ctx, state, pal, rng, clock);
  requestAnimationFrame(frame);
  void notchSlot;
  void quietFor;
}

if (shot) {
  applyShot(state, shot, rng);
  // Render the still, then announce it twice: an attribute for dump-dom, an event for waiters.
  const pal = paletteFor(state.settled.size);
  render(ctx, state, pal, rng, 3.2);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.setAttribute('data-shot-ready', '1');
      window.__shotReady = true;
      window.dispatchEvent(new CustomEvent('shotready', { detail: { shot } }));
    });
  });
} else {
  requestAnimationFrame(frame);
}

// A tiny handle for headless playtests: read the dial, force a settle, or check mute.
window.__lullock = {
  get angle() {
    return state.angle;
  },
  get settled() {
    return state.settled.size;
  },
  get phase() {
    return state.phase;
  },
  get muted() {
    return isMuted();
  },
  get slot() {
    return notchSlot(state.angle).slot;
  },
  get dist() {
    return notchSlot(state.angle).dist;
  },
};
