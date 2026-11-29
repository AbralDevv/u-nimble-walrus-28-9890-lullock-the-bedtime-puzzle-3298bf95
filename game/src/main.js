// Entry point and fixed-timestep session loop for Lullock.
// ?seed=N makes the sky, hillside, and piece layout deterministic.
// ?shot=start|play|dim|end&seed=1 stages that scene, paints twice, and sets window.__shotReady = true.

import { MAX_FRAME, PHASE_PLAY, PIECE_COUNT, STEP } from './config.js';
import { computeQuietingProfile, createLullabyAudio } from './audio.js';
import { ACTION_MUTE, ACTION_RESTART, ACTION_START, createInputController } from './input.js';
import {
  EVENT_ALL_SETTLED,
  EVENT_BREATH_EXHALE,
  EVENT_BREATH_INHALE,
  EVENT_GOODNIGHT,
  EVENT_SETTLED,
  createPuzzleWorld,
} from './puzzle.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('lullock');
const statusEl = document.getElementById('status');

const world = createPuzzleWorld(createRandom(seed));
const renderer = createRenderer(canvas, seed);

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

export function runShot(name) {
  stageShot(name, world);
  const profile = computeQuietingProfile(world.state.visualProgress, world.state.closingDescent);
  const shotAudioInfo = { muted: false, loudness: profile.loudness };

  let painted = 0;
  function paint() {
    renderer.draw(world.state, shotAudioInfo);
    painted += 1;
    if (painted < 2) {
      requestAnimationFrame(paint);
    } else {
      window.__lullockState = {
        phase: world.state.phase,
        settledCount: world.state.settledCount,
        visualProgress: Number(world.state.visualProgress.toFixed(4)),
        breathCycle: world.state.breath.cycleIndex,
        breathLabel: world.state.breath.label,
      };
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

export function runSession() {
  const audio = createLullabyAudio(seed);
  const input = createInputController(
    canvas,
    renderer.getLayout,
    () => world.state,
    (pieceIndex) => world.nudgeTowardPiece(pieceIndex),
    () => audio.unlock(),
  );

  let accumulator = 0;
  let lastTime = performance.now();

  function restartSession() {
    world.reset(PHASE_PLAY);
    accumulator = 0;
    announce('Lullock started. Rotate the moon dial slowly to settle eight dream pieces.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_START) {
      world.beginSession();
      announce('Session begun. Turn the dial gently with drag or arrow keys.');
    }
    if (actions & ACTION_RESTART) {
      restartSession();
    }
  }

  function stepOnce() {
    const control = input.sampleControl();
    const events = world.step(STEP, control);
    audio.update(STEP, world.state);

    if (events & EVENT_SETTLED) {
      const piece = world.state.lastSettledPiece;
      audio.playSettleChime(piece, world.state.visualProgress);
      const count = world.state.settledCount;
      announce(`${piece ? piece.name : 'Piece'} settled. ${count} of ${PIECE_COUNT}.`);
    }
    if (events & EVENT_ALL_SETTLED) {
      announce('All eight dream pieces settled. The moon is full.');
    }
    if (events & EVENT_BREATH_INHALE) {
      announce('Breathe in.');
    }
    if (events & EVENT_BREATH_EXHALE) {
      announce('Breathe out.');
    }
    if (events & EVENT_GOODNIGHT) {
      announce('Good night. Press R or click begin again.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, (now - lastTime) / 1000), MAX_FRAME);
    lastTime = now;

    handleActions();

    if (!document.hidden) {
      accumulator += dt;
      while (accumulator >= STEP) {
        stepOnce();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, audio.getInfo());
  }

  // Expose minimal read-only state hook for deterministic playtest verification.
  window.__lullockDebug = {
    getState: () => ({
      phase: world.state.phase,
      dialAngle: world.state.dialAngle,
      settledCount: world.state.settledCount,
      visualProgress: world.state.visualProgress,
      breath: { ...world.state.breath },
    }),
  };

  announce('Lullock: a puzzle that dims you to sleep. Click or press Space to begin.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runSession();
