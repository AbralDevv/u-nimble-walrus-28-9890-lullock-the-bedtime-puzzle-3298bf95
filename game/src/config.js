// Core session configuration for Lullock: slow lunar dial dynamics, eight original dream
// pieces with matching hollows and pentatonic lullaby voices, and the three-breath closing cue.

export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;
export const PIECE_COUNT = 8;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BLOOM = 'bloom';
export const PHASE_BREATHE = 'breathe';
export const PHASE_GOODNIGHT = 'goodnight';

/** Deliberately gentle dial dynamics: rotating always feels calm, weighted, and unhurried. */
export const DIAL = {
  maxSpeed: 0.56,
  keyAccel: 0.92,
  dragGain: 3.4,
  nudgeSpeed: 0.34,
  damping: 3.2,
  wheelStep: 0.085,
  resonanceTolerance: 0.38,
  settleTolerance: 0.19,
  settleHoldSeconds: 0.34,
  settleGlideSeconds: 1.2,
  settleRelativeSpeedMax: 0.42,
};

/** Closing breathing cadence: three unhurried breaths (~4s in, ~6s out) before Good night. */
export const BREATHING = {
  bloomSeconds: 1.9,
  totalBreaths: 3,
  inhaleSeconds: 4.0,
  holdInSeconds: 0.55,
  exhaleSeconds: 6.0,
  holdOutSeconds: 0.65,
  goodNightFadeSeconds: 2.4,
};

/** Proportional layout derived from the shorter display axis so every aspect ratio stays balanced. */
export function computeLayout(width, height) {
  const unit = Math.min(width * 0.58, height);
  const cx = width * 0.5;
  const cy = height * 0.505;
  return {
    width,
    height,
    unit,
    cx,
    cy,
    moonRadius: unit * 0.168,
    ringInner: unit * 0.206,
    ringRadius: unit * 0.248,
    ringOuter: unit * 0.292,
    orbitMin: unit * 0.352,
    orbitMax: unit * 0.424,
    pieceScale: unit * 0.036,
    hollowRadius: unit * 0.036,
    hudMargin: Math.max(20, unit * 0.038),
    muteButton: {
      x: width - Math.max(38, unit * 0.056),
      y: Math.max(34, unit * 0.052),
      r: Math.max(19, unit * 0.03),
    },
    restartButton: {
      x: cx,
      y: cy + unit * 0.34,
      w: Math.max(148, unit * 0.24),
      h: Math.max(38, unit * 0.058),
    },
  };
}

/**
 * Eight handcrafted nocturnal pieces arranged around the lunar ring.
 * Frequencies follow a warm D-major pentatonic scale (D4 to E5) so every settle harmonizes.
 */
export const DREAM_PIECES = [
  {
    id: 'star',
    name: 'Evening Star',
    hollowAngle: -Math.PI * 0.5,
    orbitTier: 0.22,
    driftSpeed: 0.036,
    chimeHz: 587.33, // D5
    accent: [242, 224, 174],
  },
  {
    id: 'cloud',
    name: 'Pillow Cloud',
    hollowAngle: -Math.PI * 0.25,
    orbitTier: 0.78,
    driftSpeed: -0.028,
    chimeHz: 440.0, // A4
    accent: [198, 212, 236],
  },
  {
    id: 'moth',
    name: 'Luna Moth',
    hollowAngle: 0,
    orbitTier: 0.44,
    driftSpeed: 0.044,
    chimeHz: 493.88, // B4
    accent: [194, 224, 212],
  },
  {
    id: 'key',
    name: 'Slumber Key',
    hollowAngle: Math.PI * 0.25,
    orbitTier: 0.86,
    driftSpeed: -0.031,
    chimeHz: 369.99, // F#4
    accent: [228, 200, 152],
  },
  {
    id: 'feather',
    name: 'Owl Feather',
    hollowAngle: Math.PI * 0.5,
    orbitTier: 0.34,
    driftSpeed: 0.029,
    chimeHz: 329.63, // E4
    accent: [228, 224, 218],
  },
  {
    id: 'shell',
    name: 'Tide Shell',
    hollowAngle: Math.PI * 0.75,
    orbitTier: 0.68,
    driftSpeed: -0.038,
    chimeHz: 293.66, // D4
    accent: [232, 204, 206],
  },
  {
    id: 'firefly',
    name: 'Lantern Firefly',
    hollowAngle: Math.PI,
    orbitTier: 0.16,
    driftSpeed: 0.048,
    chimeHz: 659.25, // E5
    accent: [244, 214, 146],
  },
  {
    id: 'boat',
    name: 'Paper Boat',
    hollowAngle: -Math.PI * 0.75,
    orbitTier: 0.60,
    driftSpeed: -0.026,
    chimeHz: 554.37, // C#5? Use D5/A4 harmony -> 392? Wait: stick strictly to D major pentatonic: F#5 = 739.99 or A4 = 440 -> use 587.33/2 = 293.66 or 493.88
    accent: [214, 220, 232],
  },
];

// Keep Paper Boat strictly on D major pentatonic (A4 octave warmth: 440 -> 369.99/2? No, 587.33/2=293.66, let's use A3=220 or F#4=369.99 or E4=329.63 or D5=587.33 -> let's use 440.0 / 2? No, 293.66..659.25 is sweet music-box range!)
DREAM_PIECES[7].chimeHz = 440.0;
