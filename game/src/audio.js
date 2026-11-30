// Music-box pentatonic over a soft pad. Built lazily on first start, quieted by the dim curve.
import { quietFor } from './dimming.js';

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const PAD = [130.81, 196.0, 261.63, 329.63];

let ac = null;
let master = null;
let padGain = null;
let timer = null;
let muted = false;
let step = 0;
const live = new Set();

function note(freq, when, gain, dur) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + dur + 0.05);
  const o2 = ac.createOscillator();
  const g2 = ac.createGain();
  o2.type = 'triangle';
  o2.frequency.value = freq * 2.005;
  g2.gain.setValueAtTime(0, when);
  g2.gain.linearRampToValueAtTime(gain * 0.22, when + 0.01);
  g2.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.7);
  o2.connect(g2).connect(master);
  o2.start(when);
  o2.stop(when + dur);
  live.add(o);
  o.onended = () => live.delete(o);
}

function pad() {
  padGain = ac.createGain();
  padGain.gain.value = 0.06;
  padGain.connect(master);
  for (const f of PAD) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const lfo = ac.createOscillator();
    const lg = ac.createGain();
    lfo.frequency.value = 0.06 + f * 0.0002;
    lg.gain.value = 0.7;
    lfo.connect(lg).connect(o.frequency);
    o.connect(padGain);
    o.start();
    lfo.start();
  }
}

export function ensureAudio() {
  if (ac) return ac;
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) return null;
  ac = new Ctor();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ac.destination);
  pad();
  return ac;
}

export function startMusic() {
  ensureAudio();
  if (!ac || timer) return;
  const tick = () => {
    if (!ac) return;
    const when = ac.currentTime + 0.05;
    const pick = SCALE[step % SCALE.length];
    note(pick, when, 0.085, 2.6);
    if (step % 4 === 0) note(pick / 2, when + 0.24, 0.05, 3.4);
    step++;
  };
  tick();
  timer = setInterval(tick, 1500);
}

export function setMuted(v) {
  muted = !!v;
  if (master && ac) master.gain.setTargetAtTime(muted ? 0 : 0.9 * quietFor(globalThis.__lullockSettled ?? 0), ac.currentTime, 0.5);
}

export function isMuted() {
  return muted;
}

// The music quiets from 1.0 to ~0.25 as the pieces settle: one curve, shared with the dimming.
export function applyQuiet(settled) {
  globalThis.__lullockSettled = settled;
  if (!ac || !master) return;
  const target = muted ? 0 : 0.9 * quietFor(settled);
  master.gain.setTargetAtTime(target, ac.currentTime, 1.6);
  if (padGain) padGain.gain.setTargetAtTime(0.06 * (0.35 + quietFor(settled) * 0.65), ac.currentTime, 1.6);
}

export function swellForSettle() {
  if (!ac) return;
  const when = ac.currentTime + 0.02;
  note(SCALE[(step + 3) % SCALE.length] * 1.5, when, 0.05, 3.2);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
}
