// Deterministic screenshot staging (?shot=start|play|dim|end&seed=1).
// Each scene runs the real puzzle rules forward from a fresh seeded world using a calm
// autopilot that rotates the moon dial gently, settles dream pieces through the real
// tolerance and glide mechanics, and captures genuine moments of the dimming wind-down.

import { PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE, STEP } from './config.js';
import { angleDelta, wrapAngle } from './puzzle.js';

const TITLE_SECONDS = 4.6;
const MAX_PLAY_STEPS = 60 * 140;

/**
 * Choose a gentle key axis (-1, 0, 1) to align the nearest unsettled dream piece
 * with its carved hollow on the moon ring.
 */
export function guideDialTowardPiece(state, stopBeforeTarget = false) {
  let chosen = null;
  let smallestAbs = Infinity;

  for (let i = 0; i < state.pieces.length; i += 1) {
    const piece = state.pieces[i];
    if (piece.state !== 'drifting') continue;
    const desiredDial = wrapAngle(piece.angle - piece.hollowAngle);
    const delta = angleDelta(state.dialAngle, desiredDial);
    const abs = Math.abs(delta);
    if (abs < smallestAbs) {
      smallestAbs = abs;
      chosen = { delta, abs };
    }
  }

  if (!chosen) return 0;

  if (stopBeforeTarget) {
    // Hold delicately inside the proximity resonance arc so the gossamer thread glows clearly.
    const desiredOffset = 0.24;
    if (chosen.abs <= desiredOffset) return 0;
    return chosen.delta > 0 ? 1 : -1;
  }

  if (chosen.abs < 0.04) return 0;
  return chosen.delta > 0 ? 1 : -1;
}

function advanceUntilSettled(world, targetSettled, extraSettleSeconds) {
  for (let step = 0; step < MAX_PLAY_STEPS; step += 1) {
    if (world.state.settledCount >= targetSettled) break;
    const axis = guideDialTowardPiece(world.state, false);
    world.step(STEP, { keyAxis: axis, dragDelta: 0, wheelDelta: 0 });
  }

  // Let settling glides finish and the dimming curve settle smoothly, while nudging
  // delicately into resonance with the next drifting piece without settling an extra one.
  const coastSteps = Math.round(extraSettleSeconds / STEP);
  for (let step = 0; step < coastSteps; step += 1) {
    const canGuide = targetSettled < 8 && world.state.settledCount === targetSettled;
    const axis = canGuide && step > coastSteps * 0.35 ? guideDialTowardPiece(world.state, true) : 0;
    world.step(STEP, { keyAxis: axis, dragDelta: 0, wheelDelta: 0 });
    if (canGuide && world.state.maxResonance >= 0.72 && step > coastSteps * 0.55) {
      // Stop right as the alignment arc blooms cleanly into view.
      break;
    }
  }
}

/**
 * Stage the requested deterministic scene:
 * - start: bright twilight dusk title screen with crescent moon dial and all 8 pieces
 * - play: mid-session (~4/8 settled) with smooth visible dimming and glowing alignment arc
 * - dim: late-session (7/8 settled) deep hushed midnight with one last drifting piece
 * - end: all 8/8 settled, full moon, closing breathing cue ("breathe in…", breath 2 of 3)
 * - goodnight: after all 3 breaths complete ("Good night." + "begin again")
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset(PHASE_PLAY);
    advanceUntilSettled(world, 4, 3.8);
    return { name: 'play' };
  }

  if (name === 'dim') {
    world.reset(PHASE_PLAY);
    advanceUntilSettled(world, 7, 4.2);
    return { name: 'dim' };
  }

  if (name === 'end' || name === 'goodnight') {
    world.reset(PHASE_PLAY);
    advanceUntilSettled(world, 8, 2.0);
    // Advance smoothly through full-moon bloom into the closing breathing cue.
    for (let step = 0; step < MAX_PLAY_STEPS; step += 1) {
      world.step(STEP, null);
      if (
        name === 'end' &&
        world.state.phase === PHASE_BREATHE &&
        world.state.breath.cycleIndex === 1 &&
        world.state.breath.stage === 'inhale' &&
        world.state.breath.stageTime >= 2.75
      ) {
        break;
      }
      if (
        name === 'goodnight' &&
        world.state.phase === PHASE_GOODNIGHT &&
        world.state.goodNightFade >= 0.99
      ) {
        break;
      }
    }
    return { name };
  }

  // Default: 'start' title scene at twilight dusk opening.
  world.reset(PHASE_TITLE);
  const steps = Math.round(TITLE_SECONDS / STEP);
  for (let step = 0; step < steps; step += 1) {
    world.step(STEP, null);
  }
  return { name: 'start' };
}
