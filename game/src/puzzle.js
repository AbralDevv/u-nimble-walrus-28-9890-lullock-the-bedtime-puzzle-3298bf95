// The session's one rule: hold the notch on a hollow, the piece settles, the moon fills.
import { PIECES, SLOT_COUNT, slotAngle, SETTLE_TOL, DWELL, SHOT_SETTLED, BREATH } from './config.js';

function norm(a) {
  let x = a % (Math.PI * 2);
  if (x > Math.PI) x -= Math.PI * 2;
  if (x < -Math.PI) x += Math.PI * 2;
  return x;
}

export function createSession(seedText) {
  return {
    seed: seedText,
    phase: 'title',
    angle: 0.0,
    vel: 0,
    settled: new Set(),
    dwell: 0,
    dwellSlot: -1,
    elapsed: 0,
    breathT: 0,
    frozen: false,
    hint: true,
  };
}

// Which hollow the notch is closest to right now.
export function notchSlot(angle) {
  const target = angle - Math.PI / 2;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < SLOT_COUNT; i++) {
    const d = Math.abs(norm(slotAngle(i) - target));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { slot: best, dist: bestD };
}

// One step of the loop. dt in seconds. Returns true when a piece has just settled.
export function stepSession(s, dt, rotating) {
  s.elapsed += dt;
  if (s.phase === 'title') {
    s.angle += 0.12 * dt;
    return false;
  }
  if (s.frozen) return false;

  if (s.phase === 'breath') {
    s.breathT = Math.min(30, s.breathT + dt);
    return false;
  }

  if (rotating) s.hint = false;
  s.angle += s.vel * dt;
  const { slot, dist } = notchSlot(s.angle);
  if (dist < SETTLE_TOL && !s.settled.has(slot)) {
    if (s.dwellSlot !== slot) {
      s.dwellSlot = slot;
      s.dwell = 0;
    }
    s.dwell += dt;
    if (s.dwell >= DWELL) {
      s.settled.add(slot);
      s.dwell = 0;
      s.dwellSlot = -1;
      if (s.settled.size >= SLOT_COUNT) {
        s.phase = 'breath';
        s.breathT = 0;
      }
      return true;
    }
  } else {
    s.dwell = Math.max(0, s.dwell - dt * 1.6);
    if (dist >= SETTLE_TOL) s.dwellSlot = -1;
  }
  return false;
}

// Shot mode freezes the session at a stated number of settled pieces, mid-way into the next.
export function applyShot(s, shotName, rng) {
  s.frozen = true;
  s.phase = shotName === 'end' ? 'breath' : 'play';
  const n = SHOT_SETTLED[shotName] ?? 0;
  s.settled = new Set();
  for (let i = 0; i < n; i++) s.settled.add(i);
  // The notch sits just off the next hollow, so a piece is caught in flight.
  s.angle = slotAngle(n % SLOT_COUNT) - Math.PI / 2 + 0.62;
  s.elapsed = n * 26;
  s.hint = shotName === 'start';
  if (shotName === 'end') {
    s.breathT = BREATH.inhale * 0.62;
  }
  s.dwell = 0.5;
  s.dwellSlot = n % SLOT_COUNT;
  s.rng = rng;
  return s;
}

// Breath progress for the closing cue: which of four beats we are in, 0..1 within it.
export function breathState(breathT) {
  const cycle = BREATH.inhale + BREATH.exhale;
  const i = Math.floor(breathT / cycle);
  const inCycle = breathT - i * cycle;
  const inhale = inCycle < BREATH.inhale;
  const span = inhale ? BREATH.inhale : BREATH.exhale;
  const k = inhale ? inCycle / BREATH.inhale : (inCycle - BREATH.inhale) / BREATH.exhale;
  const eased = inhale ? k * k * (3 - 2 * k) : 1 - (1 - (1 - k) * (1 - k) * (1 - (1 - k))) ;
  return {
    index: Math.min(BREATH.count - 1, i),
    done: Math.min(BREATH.count, i + 1),
    inhale,
    k: Math.min(1, Math.max(0, eased)),
    raw: Math.min(1, Math.max(0, k)),
    span,
  };
}
