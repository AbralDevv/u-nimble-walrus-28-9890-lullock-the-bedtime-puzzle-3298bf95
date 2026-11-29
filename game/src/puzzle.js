// Pure simulation of a Lullock session: one slow rotating moon dial, eight drifting dream
// pieces with matching hollows, soft proximity resonance, continuous dimming progress,
// and the closing three-breath wind-down cue.

import {
  BREATHING,
  DIAL,
  DREAM_PIECES,
  PHASE_BLOOM,
  PHASE_BREATHE,
  PHASE_GOODNIGHT,
  PHASE_PLAY,
  PHASE_TITLE,
  PIECE_COUNT,
} from './config.js';
import { clamp, lerp, smoothstep } from './dimming.js';
import { seededRange } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SETTLED = 1 << 0;
export const EVENT_ALL_SETTLED = 1 << 1;
export const EVENT_BREATH_INHALE = 1 << 2;
export const EVENT_BREATH_EXHALE = 1 << 3;
export const EVENT_GOODNIGHT = 1 << 4;

const TWO_PI = Math.PI * 2;

export function wrapAngle(angle) {
  let wrapped = (angle + Math.PI) % TWO_PI;
  if (wrapped < 0) wrapped += TWO_PI;
  return wrapped - Math.PI;
}

/** Shortest signed angle from `from` to `to`, in [-PI, PI]. */
export function angleDelta(from, to) {
  return wrapAngle(to - from);
}

function createInitialPieces(random) {
  // Unique required dial offsets (>= 0.68 rad apart) chosen so all 8 pieces start
  // cleanly separated around the sky and settle strictly one by one as the dial turns.
  const requiredOffsets = [-2.75, -1.3, 0.58, -0.62, 1.28, 2.7, -2.02, 1.98];
  return DREAM_PIECES.map((spec, index) => {
    const jitter = seededRange(random, -0.07, 0.07);
    const angle = wrapAngle(spec.hollowAngle + requiredOffsets[index] + jitter);
    return {
      index,
      id: spec.id,
      name: spec.name,
      hollowAngle: spec.hollowAngle,
      chimeHz: spec.chimeHz,
      accent: spec.accent,
      orbitTier: clamp(spec.orbitTier + seededRange(random, -0.05, 0.05), 0.1, 0.92),
      driftSpeed: spec.driftSpeed * seededRange(random, 0.9, 1.12),
      angle,
      bobPhase: seededRange(random, 0, TWO_PI),
      bobRate: seededRange(random, 0.42, 0.68),
      idlePhase: seededRange(random, 0, TWO_PI),
      state: 'drifting', // 'drifting' | 'settling' | 'settled'
      resonance: 0,
      holdTimer: 0,
      settleProgress: 0,
      settleStartAngle: angle,
      settleStartTier: spec.orbitTier,
      settledAt: -1,
    };
  });
}

function createMotes(random) {
  const motes = [];
  for (let i = 0; i < 34; i += 1) {
    motes.push({
      angle: seededRange(random, 0, TWO_PI),
      radiusNorm: seededRange(random, 0.22, 0.62),
      drift: seededRange(random, -0.022, 0.022),
      bobPhase: seededRange(random, 0, TWO_PI),
      size: seededRange(random, 0.8, 2.1),
      warmth: random(),
    });
  }
  return motes;
}

export function createPuzzleWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    time: 0,
    playTime: 0,
    dialAngle: 0,
    dialVelocity: 0,
    nudgeTargetAngle: null,
    pieces: [],
    settledCount: 0,
    visualProgress: 0,
    closingDescent: 0,
    moonPhase: 0.26, // 0.26 crescent at opening -> 1.0 full moon when all 8 settle
    maxResonance: 0,
    activeResonanceIndex: -1,
    lastSettledPiece: null,
    ripples: [],
    motes: [],
    bloomTimer: 0,
    breath: {
      cycleIndex: 0,
      stage: 'inhale', // 'inhale' | 'hold-in' | 'exhale' | 'hold-out'
      stageTime: 0,
      expansion: 0,
      cycleFraction: 0,
      label: 'breathe in…',
    },
    goodNightFade: 0,
  };

  function reset(startPhase = PHASE_TITLE) {
    state.phase = startPhase;
    state.time = 0;
    state.playTime = 0;
    state.dialAngle = 0;
    state.dialVelocity = 0;
    state.nudgeTargetAngle = null;
    state.pieces = createInitialPieces(random);
    state.settledCount = 0;
    state.visualProgress = 0;
    state.closingDescent = 0;
    state.moonPhase = 0.26;
    state.maxResonance = 0;
    state.activeResonanceIndex = -1;
    state.lastSettledPiece = null;
    state.ripples = [];
    state.motes = createMotes(random);
    state.bloomTimer = 0;
    state.breath = {
      cycleIndex: 0,
      stage: 'inhale',
      stageTime: 0,
      expansion: 0,
      cycleFraction: 0,
      label: 'breathe in…',
    };
    state.goodNightFade = 0;
  }

  function beginSession() {
    if (state.phase === PHASE_TITLE) {
      state.phase = PHASE_PLAY;
      state.playTime = 0;
    }
  }

  /** Gently nudge the dial toward aligning a clicked unsettled piece with its hollow. */
  function nudgeTowardPiece(pieceIndex) {
    if (state.phase !== PHASE_PLAY) return;
    const piece = state.pieces[pieceIndex];
    if (!piece || piece.state !== 'drifting') return;
    const desiredDial = wrapAngle(piece.angle - piece.hollowAngle);
    const delta = angleDelta(state.dialAngle, desiredDial);
    state.nudgeTargetAngle = state.dialAngle + delta;
  }

  /** World angle of piece i's carved hollow on the rotating moon ring. */
  function hollowWorldAngle(piece) {
    return wrapAngle(state.dialAngle + piece.hollowAngle);
  }

  function settleDreamPiece(piece) {
    piece.state = 'settling';
    piece.settleProgress = 0;
    piece.settleStartAngle = piece.angle;
    piece.settleStartTier = piece.orbitTier;
    piece.holdTimer = 0;
    piece.resonance = 1;
    piece.settledAt = state.time;
    state.settledCount += 1;
    state.lastSettledPiece = piece;
    state.nudgeTargetAngle = null;
    state.ripples.push({
      angle: hollowWorldAngle(piece),
      age: 0,
      duration: 2.6,
      accent: piece.accent,
    });
  }

  function stepBreathingCue(dt) {
    let events = EVENT_NONE;
    const b = state.breath;
    b.stageTime += dt;

    if (b.stage === 'inhale') {
      const f = clamp(b.stageTime / BREATHING.inhaleSeconds, 0, 1);
      // Smooth sinusoidal inhale expansion (0 -> 1)
      b.expansion = 0.5 - 0.5 * Math.cos(f * Math.PI);
      b.cycleFraction = f * 0.4;
      b.label = 'breathe in…';
      if (b.stageTime >= BREATHING.inhaleSeconds) {
        b.stage = 'hold-in';
        b.stageTime = 0;
      }
    } else if (b.stage === 'hold-in') {
      b.expansion = 1;
      b.cycleFraction = 0.4 + 0.05 * clamp(b.stageTime / BREATHING.holdInSeconds, 0, 1);
      b.label = 'breathe in…';
      if (b.stageTime >= BREATHING.holdInSeconds) {
        b.stage = 'exhale';
        b.stageTime = 0;
        b.label = 'breathe out…';
        events |= EVENT_BREATH_EXHALE;
      }
    } else if (b.stage === 'exhale') {
      const f = clamp(b.stageTime / BREATHING.exhaleSeconds, 0, 1);
      // Longer, soothing sinusoidal exhale contraction (1 -> 0)
      b.expansion = 0.5 + 0.5 * Math.cos(f * Math.PI);
      b.cycleFraction = 0.45 + f * 0.5;
      b.label = 'breathe out…';
      if (b.stageTime >= BREATHING.exhaleSeconds) {
        b.stage = 'hold-out';
        b.stageTime = 0;
      }
    } else {
      b.expansion = 0;
      b.cycleFraction = 0.95 + 0.05 * clamp(b.stageTime / BREATHING.holdOutSeconds, 0, 1);
      b.label = 'breathe out…';
      if (b.stageTime >= BREATHING.holdOutSeconds) {
        b.cycleIndex += 1;
        if (b.cycleIndex >= BREATHING.totalBreaths) {
          state.phase = PHASE_GOODNIGHT;
          state.goodNightFade = 0;
          events |= EVENT_GOODNIGHT;
        } else {
          b.stage = 'inhale';
          b.stageTime = 0;
          b.label = 'breathe in…';
          events |= EVENT_BREATH_INHALE;
        }
      }
    }
    return events;
  }

  /**
   * Advance the session by one fixed timestep `dt`.
   * `control`: { keyAxis (-1..1), dragDelta (radians), wheelDelta (radians) }
   */
  function stepPuzzleSession(dt, control = null) {
    let events = EVENT_NONE;
    state.time += dt;
    state.lastSettledPiece = null;

    // Gentle drift of ambient motes slows down smoothly as sleep approaches.
    const driftCalm = lerp(1.0, 0.34, state.visualProgress);
    for (let i = 0; i < state.motes.length; i += 1) {
      const mote = state.motes[i];
      mote.angle = wrapAngle(mote.angle + mote.drift * driftCalm * dt);
      mote.bobPhase += dt * 0.5 * driftCalm;
    }

    // Update soft settle ripples.
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      const ripple = state.ripples[i];
      ripple.age += dt;
      if (ripple.age >= ripple.duration) state.ripples.splice(i, 1);
    }

    // Smooth continuous dimming and lunar waxing progress — never abrupt.
    const targetProgress = state.settledCount / PIECE_COUNT;
    const progressEase = 1 - Math.exp(-dt * 0.95);
    state.visualProgress += (targetProgress - state.visualProgress) * progressEase;

    const targetMoonPhase =
      state.phase === PHASE_BLOOM || state.phase === PHASE_BREATHE || state.phase === PHASE_GOODNIGHT
        ? 1.0
        : lerp(0.26, 0.88, state.visualProgress);
    state.moonPhase += (targetMoonPhase - state.moonPhase) * (1 - Math.exp(-dt * 1.1));

    // Gentle extra descent into sleep-dark night across bloom, breathing, and Good night.
    let targetDescent = 0;
    if (state.phase === PHASE_BLOOM) {
      targetDescent = 0.05 * smoothstep(0, BREATHING.bloomSeconds, state.bloomTimer);
    } else if (state.phase === PHASE_BREATHE) {
      const breathProgress = (state.breath.cycleIndex + state.breath.cycleFraction) / BREATHING.totalBreaths;
      targetDescent = lerp(0.05, 0.13, breathProgress);
    } else if (state.phase === PHASE_GOODNIGHT) {
      targetDescent = 0.15;
    }
    state.closingDescent += (targetDescent - state.closingDescent) * (1 - Math.exp(-dt * 0.7));

    if (state.phase === PHASE_TITLE) {
      // On the title screen the sky and pieces breathe slowly at dusk without rushing.
      state.dialAngle = wrapAngle(state.dialAngle + 0.018 * dt);
      for (let i = 0; i < state.pieces.length; i += 1) {
        const piece = state.pieces[i];
        piece.angle = wrapAngle(piece.angle + piece.driftSpeed * 0.7 * dt);
        piece.bobPhase += piece.bobRate * dt;
        piece.idlePhase += dt;
      }
      return events;
    }

    if (state.phase === PHASE_PLAY) {
      state.playTime += dt;
      const keyAxis = control ? clamp(control.keyAxis || 0, -1, 1) : 0;
      const dragDelta = control ? control.dragDelta || 0 : 0;
      const wheelDelta = control ? control.wheelDelta || 0 : 0;

      const hasManualInput = Math.abs(keyAxis) > 0.01 || Math.abs(dragDelta) > 0.0001 || Math.abs(wheelDelta) > 0.0001;
      if (hasManualInput) state.nudgeTargetAngle = null;

      if (Math.abs(dragDelta) > 0.00001) {
        // Dragging guides velocity gently toward the pointer motion, strictly clamped to slow pace.
        const desiredVel = clamp((dragDelta / dt) * 0.55, -DIAL.maxSpeed, DIAL.maxSpeed);
        state.dialVelocity += (desiredVel - state.dialVelocity) * clamp(DIAL.dragGain * dt * 3, 0, 1);
      } else if (Math.abs(keyAxis) > 0.01) {
        state.dialVelocity += keyAxis * DIAL.keyAccel * dt;
      } else if (state.nudgeTargetAngle !== null) {
        const remaining = state.nudgeTargetAngle - state.dialAngle;
        if (Math.abs(remaining) < 0.015) {
          state.nudgeTargetAngle = null;
        } else {
          const desired = clamp(remaining * 1.4, -DIAL.nudgeSpeed, DIAL.nudgeSpeed);
          state.dialVelocity += (desired - state.dialVelocity) * clamp(dt * 3.0, 0, 1);
        }
      } else {
        // Velvety exponential damping back to stillness.
        state.dialVelocity *= Math.exp(-DIAL.damping * dt);
      }

      if (Math.abs(wheelDelta) > 0.00001) {
        state.dialVelocity += clamp(wheelDelta, -0.35, 0.35);
      }

      state.dialVelocity = clamp(state.dialVelocity, -DIAL.maxSpeed, DIAL.maxSpeed);
      state.dialAngle = wrapAngle(state.dialAngle + state.dialVelocity * dt);
      if (state.nudgeTargetAngle !== null) {
        // Keep nudge target unwrapped relative to current dialAngle.
        state.nudgeTargetAngle = state.dialAngle + angleDelta(state.dialAngle, state.nudgeTargetAngle);
      }

      // Advance pieces, measure proximity resonance, and settle aligned pieces softly.
      let bestResonance = 0;
      let bestIndex = -1;
      let settlingCount = 0;

      for (let i = 0; i < state.pieces.length; i += 1) {
        const piece = state.pieces[i];
        piece.bobPhase += piece.bobRate * driftCalm * dt;
        piece.idlePhase += dt * lerp(1.0, 0.55, state.visualProgress);

        if (piece.state === 'settled') {
          piece.angle = hollowWorldAngle(piece);
          piece.resonance = 0;
          continue;
        }

        if (piece.state === 'settling') {
          settlingCount += 1;
          piece.settleProgress = clamp(piece.settleProgress + dt / DIAL.settleGlideSeconds, 0, 1);
          const hollow = hollowWorldAngle(piece);
          const ease = smoothstep(0, 1, piece.settleProgress);
          const diff = angleDelta(piece.settleStartAngle, hollow);
          piece.angle = wrapAngle(piece.settleStartAngle + diff * ease);
          if (piece.settleProgress >= 1) {
            piece.state = 'settled';
            piece.angle = hollow;
            piece.resonance = 0;
          }
          continue;
        }

        // Drifting dream piece slows slightly when its matching hollow draws near.
        const hollow = hollowWorldAngle(piece);
        const dist = Math.abs(angleDelta(piece.angle, hollow));
        const proximity = 1 - smoothstep(DIAL.settleTolerance * 0.5, DIAL.resonanceTolerance, dist);
        piece.resonance += (proximity - piece.resonance) * clamp(dt * 5.0, 0, 1);

        if (piece.resonance > bestResonance) {
          bestResonance = piece.resonance;
          bestIndex = i;
        }

        // Dreamy natural orbit slows softly as resonance builds, inviting a calm settle.
        const resonanceSlow = lerp(1.0, 0.22, piece.resonance);
        piece.angle = wrapAngle(piece.angle + piece.driftSpeed * driftCalm * resonanceSlow * dt);

        const relSpeed = Math.abs(state.dialVelocity - piece.driftSpeed * driftCalm * resonanceSlow);
        if (dist <= DIAL.settleTolerance && relSpeed <= DIAL.settleRelativeSpeedMax) {
          piece.holdTimer += dt;
          // Gentle magnetic attraction pulls piece delicately toward its hollow center.
          const pull = angleDelta(piece.angle, hollow) * clamp(dt * 2.2, 0, 0.4);
          piece.angle = wrapAngle(piece.angle + pull);
          if (piece.holdTimer >= DIAL.settleHoldSeconds) {
            settleDreamPiece(piece);
            events |= EVENT_SETTLED;
          }
        } else {
          piece.holdTimer = Math.max(0, piece.holdTimer - dt * 1.4);
        }
      }

      state.maxResonance = bestResonance;
      state.activeResonanceIndex = bestIndex;

      if (state.settledCount === PIECE_COUNT && settlingCount === 0 && !(events & EVENT_SETTLED)) {
        state.phase = PHASE_BLOOM;
        state.bloomTimer = 0;
        events |= EVENT_ALL_SETTLED;
      }
      return events;
    }

    // In closing phases, the dial gently slows to a serene still drift while all 8 pieces stay nestled.
    state.dialVelocity *= Math.exp(-DIAL.damping * 0.8 * dt);
    state.dialAngle = wrapAngle(state.dialAngle + state.dialVelocity * dt);
    state.maxResonance = 0;
    state.activeResonanceIndex = -1;

    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      piece.idlePhase += dt * 0.45;
      piece.angle = hollowWorldAngle(piece);
      if (piece.state === 'settling') {
        piece.settleProgress = clamp(piece.settleProgress + dt / DIAL.settleGlideSeconds, 0, 1);
        if (piece.settleProgress >= 1) piece.state = 'settled';
      }
    }

    if (state.phase === PHASE_BLOOM) {
      state.bloomTimer += dt;
      if (state.bloomTimer >= BREATHING.bloomSeconds) {
        state.phase = PHASE_BREATHE;
        state.breath.cycleIndex = 0;
        state.breath.stage = 'inhale';
        state.breath.stageTime = 0;
        state.breath.expansion = 0;
        state.breath.label = 'breathe in…';
        events |= EVENT_BREATH_INHALE;
      }
      return events;
    }

    if (state.phase === PHASE_BREATHE) {
      return stepBreathingCue(dt);
    }

    if (state.phase === PHASE_GOODNIGHT) {
      state.goodNightFade = clamp(state.goodNightFade + dt / BREATHING.goodNightFadeSeconds, 0, 1);
    }

    return events;
  }

  reset(PHASE_TITLE);

  return {
    state,
    reset,
    beginSession,
    nudgeTowardPiece,
    hollowWorldAngle,
    step: stepPuzzleSession,
  };
}
