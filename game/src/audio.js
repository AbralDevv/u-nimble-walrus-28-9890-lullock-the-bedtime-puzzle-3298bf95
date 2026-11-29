// Pure WebAudio lullaby synthesizer for Lullock: zero external audio files.
// Generates a warm sine/triangle pad bed, sparse D-major pentatonic music-box plucks
// through a soft bedroom delay echo, subtle dial-turn friction whisper, soft settle
// chimes, and a whispered breath swell — all continuously quieting as progress grows.

import { PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './config.js';
import { clamp, lerp, smoothstep } from './dimming.js';
import { createRandom } from './random.js';

// Warm D-major pentatonic lullaby notes (Hz): D4, E4, F#4, A4, B4, D5, E5
const LULLABY_NOTES = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
const LULLABY_PHRASE = [3, 5, 4, 3, 2, 0, 1, 2, 3, 6, 5, 3, 2, 1, 0, 3];

/**
 * Pure continuous quieting curve tied to visual session progress (0..1) and closing descent.
 * Volume drops smoothly from 1.0 down to ~0.25 at completion (~0.16 at Good night),
 * while plucks grow sparser and the tone warms via a gliding low-pass filter.
 */
export function computeQuietingProfile(progress, closingDescent = 0) {
  const p = clamp(progress, 0, 1);
  const level = clamp(p + closingDescent, 0, 1.15);
  const smooth = smoothstep(0, 1, p);
  const fullSmooth = smoothstep(0, 1.15, level);

  return {
    masterGain: lerp(1.0, 0.25, smooth) * lerp(1.0, 0.64, smoothstep(0.95, 1.15, level)),
    pluckInterval: lerp(1.95, 5.4, smooth),
    pluckGain: lerp(0.11, 0.032, smooth),
    padGain: lerp(0.085, 0.024, fullSmooth),
    padCutoffHz: lerp(540, 165, fullSmooth),
    chimeCutoffHz: lerp(2600, 740, fullSmooth),
    loudness: lerp(1.0, 0.24, smooth),
  };
}

export function createLullabyAudio(seed) {
  const random = createRandom((seed ^ 0x4c756c) | 0);
  let ctx = null;
  let masterNode = null;
  let muteNode = null;
  let padFilter = null;
  let padGain = null;
  let breathGain = null;
  let breathOsc = null;
  let turnGain = null;
  let resonanceGain = null;
  let delayInput = null;

  let initialized = false;
  let muted = false;
  let pluckCooldown = 1.1;
  let phraseCursor = 0;
  let lastLoudness = 1.0;

  function ensureContext() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
    } catch {
      return false;
    }

    const now = ctx.currentTime;

    // Master quieting gain -> smooth mute gain -> destination
    masterNode = ctx.createGain();
    masterNode.gain.setValueAtTime(1.0, now);

    muteNode = ctx.createGain();
    muteNode.gain.setValueAtTime(muted ? 0.0001 : 0.85, now);

    masterNode.connect(muteNode);
    muteNode.connect(ctx.destination);

    // Gentle stereo-feel lullaby echo bus (feedback delay with warm low-pass rolloff)
    delayInput = ctx.createGain();
    delayInput.gain.setValueAtTime(0.42, now);
    const delay = ctx.createDelay(1.2);
    delay.delayTime.setValueAtTime(0.46, now);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1150, now);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.36, now);

    delayInput.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(masterNode);

    // Warm sine + triangle sleep pad (D3 + A3 soft fifth)
    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, now);
    padFilter.Q.setValueAtTime(0.7, now);

    padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padFilter.connect(padGain);
    padGain.connect(masterNode);

    const droneSpecs = [
      { type: 'sine', freq: 146.83, amp: 0.62 }, // D3
      { type: 'triangle', freq: 220.0, amp: 0.24 }, // A3
      { type: 'sine', freq: 293.66, amp: 0.14 }, // D4 soft shimmer
    ];
    for (let i = 0; i < droneSpecs.length; i += 1) {
      const spec = droneSpecs[i];
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.freq, now);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(spec.amp, now);
      osc.connect(voiceGain);
      voiceGain.connect(padFilter);
      osc.start(now);
    }

    // Ultra-soft dial turn tactile brush (filtered procedural noise buffer)
    const noiseLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < noiseLen; i += 1) {
      const white = random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      ch[i] = lastOut * 2.4;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const turnFilter = ctx.createBiquadFilter();
    turnFilter.type = 'bandpass';
    turnFilter.frequency.setValueAtTime(280, now);
    turnFilter.Q.setValueAtTime(1.1, now);

    turnGain = ctx.createGain();
    turnGain.gain.setValueAtTime(0.0001, now);
    noiseSrc.connect(turnFilter);
    turnFilter.connect(turnGain);
    turnGain.connect(masterNode);
    noiseSrc.start(now);

    // Subtle proximity resonance harmonic (A4 whispered sine)
    const resOsc = ctx.createOscillator();
    resOsc.type = 'sine';
    resOsc.frequency.setValueAtTime(440.0, now);
    resonanceGain = ctx.createGain();
    resonanceGain.gain.setValueAtTime(0.0001, now);
    resOsc.connect(resonanceGain);
    resonanceGain.connect(masterNode);
    resOsc.start(now);

    // Closing breathing cue harmonic swell (pure D4 sine)
    breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.setValueAtTime(293.66, now);
    breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathOsc.connect(breathGain);
    breathGain.connect(masterNode);
    breathOsc.start(now);

    initialized = true;
    return true;
  }

  function scheduleLullabyPluck(freqHz, amplitude, cutoffHz, duration = 2.6) {
    if (!initialized || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const voiceFilter = ctx.createBiquadFilter();
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.setValueAtTime(cutoffHz, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amplitude, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freqHz, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freqHz * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, now);

    fund.connect(voiceFilter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(voiceFilter);
    voiceFilter.connect(env);
    env.connect(masterNode);
    env.connect(delayInput);

    fund.start(now);
    overtone.start(now);
    fund.stop(now + duration + 0.08);
    overtone.stop(now + duration + 0.08);
  }

  function playSettleChime(piece, progress) {
    if (!ensureContext() || !ctx || ctx.state !== 'running') return;
    const profile = computeQuietingProfile(progress);
    const baseHz = piece ? piece.chimeHz : 440;
    const amp = lerp(0.16, 0.065, clamp(progress, 0, 1));

    // Soft two-note music-box chime: piece's note followed gently by a warm harmonic fifth.
    scheduleLullabyPluck(baseHz, amp, profile.chimeCutoffHz, 3.2);
    const fifthHz = baseHz > 520 ? baseHz * 0.75 : baseHz * 1.498;
    window.setTimeout(() => {
      if (ctx && ctx.state === 'running') {
        scheduleLullabyPluck(fifthHz, amp * 0.52, profile.chimeCutoffHz * 0.85, 3.6);
      }
    }, 150);
  }

  function update(dt, state) {
    const profile = computeQuietingProfile(state.visualProgress, state.closingDescent);
    lastLoudness = profile.loudness;

    if (!initialized || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Continuously smooth master volume and pad warmth — never sudden jumps.
    masterNode.gain.setTargetAtTime(profile.masterGain, now, 0.45);
    padFilter.frequency.setTargetAtTime(profile.padCutoffHz, now, 0.55);

    const padActive =
      state.phase === PHASE_GOODNIGHT
        ? profile.padGain * 0.35
        : state.phase === PHASE_TITLE
          ? profile.padGain * 0.65
          : profile.padGain;
    padGain.gain.setTargetAtTime(padActive, now, 0.6);

    // Subtle tactile brush when slowly turning the moon dial.
    const turnLevel =
      state.phase === PHASE_PLAY ? clamp(Math.abs(state.dialVelocity) / 0.56, 0, 1) * 0.022 : 0.0001;
    turnGain.gain.setTargetAtTime(Math.max(0.0001, turnLevel), now, 0.12);

    // Gentle alignment shimmer as a piece nears its hollow.
    const resLevel = state.phase === PHASE_PLAY ? state.maxResonance * 0.028 : 0.0001;
    resonanceGain.gain.setTargetAtTime(Math.max(0.0001, resLevel), now, 0.18);

    // Closing breathing cue harmonic swell synced to 4s inhale / 6s exhale.
    if (state.phase === PHASE_BREATHE) {
      const exp = state.breath.expansion;
      breathOsc.frequency.setTargetAtTime(lerp(220.0, 293.66, exp), now, 0.3);
      breathGain.gain.setTargetAtTime(0.008 + exp * 0.055, now, 0.25);
    } else {
      breathGain.gain.setTargetAtTime(0.0001, now, 0.5);
    }

    // Sparse pentatonic music-box plucks that drift further apart as the puzzle settles.
    if (state.phase === PHASE_PLAY || state.phase === PHASE_TITLE) {
      pluckCooldown -= dt;
      if (pluckCooldown <= 0) {
        const noteIdx = LULLABY_PHRASE[phraseCursor % LULLABY_PHRASE.length];
        phraseCursor += 1;
        const hz = LULLABY_NOTES[noteIdx];
        const amp = state.phase === PHASE_TITLE ? profile.pluckGain * 0.55 : profile.pluckGain;
        scheduleLullabyPluck(hz, amp, profile.chimeCutoffHz, lerp(2.6, 3.6, state.visualProgress));
        const jitter = 0.85 + random() * 0.35;
        pluckCooldown = profile.pluckInterval * jitter;
      }
    }
  }

  function toggleMute() {
    muted = !muted;
    if (initialized && ctx && muteNode) {
      muteNode.gain.setTargetAtTime(muted ? 0.0001 : 0.85, ctx.currentTime, 0.12);
    }
    return muted;
  }

  function unlock() {
    ensureContext();
  }

  function getInfo() {
    return {
      muted,
      loudness: lastLoudness,
    };
  }

  return {
    unlock,
    update,
    playSettleChime,
    toggleMute,
    getInfo,
  };
}
