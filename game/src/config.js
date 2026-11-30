// Every tunable of the bedtime session in one place: stage size, the moon-dial geometry, the slow
// rotation cap, the dwell a niche must sit under the notch before its piece settles, the eight
// dream pieces, the three-breath closing cue, and the settled counts the four staged shots freeze.
// Rewritten whole this session: the settle window (two tolerances of travel at the rotation cap)
// was shorter than the dwell, so no piece could ever settle while a key was held — the settle
// window is now comfortably longer than the dwell it has to survive.
export const W = 1280;
export const H = 720;
export const CX = W / 2;
export const CY = 344;
export const MOON_R = 158;
export const RING_R = 214;
export const DIAL_R = 250;
export const HORIZON = 520;

// Rotation: the dial is slow on purpose. ROT_MAX is the hard cap, SLOW_ROT the gentle drift.
export const ROT_MAX = 0.46;
export const SLOW_ROT = 0.26;
// A piece settles once its hollow has stayed within SETTLE_TOL of the notch for DWELL seconds;
// 2 * SETTLE_TOL / ROT_MAX = 0.96 s of travel, comfortably longer than DWELL, so turning the
// dial by hand or by arrow key can always land a piece.
export const DWELL = 0.62;
export const SETTLE_TOL = 0.22;

export const SLOT_COUNT = 8;
export const PIECES = ['star', 'cloud', 'moth', 'key', 'feather', 'shell', 'firefly', 'boat'];
export const PIECE_LABEL = {
  star: 'a star',
  cloud: 'a cloud',
  moth: 'a moth',
  key: 'a small key',
  feather: 'a feather',
  shell: 'a shell',
  firefly: 'a firefly',
  boat: 'a paper boat',
};

// The close: three breaths, four seconds in, six seconds out (thirty seconds in all).
export const BREATH = { count: 3, inhale: 4, exhale: 6 };

// Slot i sits at the top of the dial and steps round clockwise; angle 0 is twelve o'clock.
export const slotAngle = (i) => -Math.PI / 2 + i * ((Math.PI * 2) / SLOT_COUNT);

// How many pieces the four staged screenshots freeze: the opening, mid-dusk, deep night, close.
export const SHOT_SETTLED = { start: 1, play: 4, dim: 7, end: 8 };

export const TITLE = 'LULLOCK';
export const SUBTITLE = 'a slow moon-dial for the end of the day';