// Continuous twilight-to-midnight dimming curve for Lullock.
// Every visual parameter (sky palette, horizon dusk blush, star rise-and-dim curve,
// moon halo softness, vignette depth, distant cottage lamp) interpolates smoothly
// with session progress so the light winds down without a single abrupt jump.

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mixRgb(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function rgbCss(rgb) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

export function rgbaCss(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1).toFixed(4)})`;
}

/**
 * Five nocturnal color stops spanning bright blue-hour dusk (0.0) through
 * hushed evening indigo (0.45), deep midnight (0.85), and sleep-dark velvet (1.15).
 */
const NIGHT_STOPS = [
  {
    at: 0.0,
    skyTop: [30, 39, 82],
    skyMid: [45, 53, 98],
    skyHorizon: [79, 69, 108],
    duskBlush: [132, 98, 122],
    hillBack: [38, 40, 74],
    hillFront: [22, 25, 50],
    moonLit: [246, 238, 218],
    moonShadow: [42, 48, 86],
    moonHalo: [224, 212, 186],
    dialRing: [36, 44, 78],
    dialMetal: [212, 196, 158],
    textPrimary: [242, 236, 220],
    textMuted: [192, 190, 206],
  },
  {
    at: 0.35,
    skyTop: [20, 27, 60],
    skyMid: [30, 38, 76],
    skyHorizon: [48, 49, 84],
    duskBlush: [84, 68, 98],
    hillBack: [25, 29, 56],
    hillFront: [15, 18, 38],
    moonLit: [232, 224, 202],
    moonShadow: [27, 33, 62],
    moonHalo: [198, 190, 168],
    dialRing: [25, 31, 58],
    dialMetal: [190, 176, 142],
    textPrimary: [226, 220, 204],
    textMuted: [164, 166, 184],
  },
  {
    at: 0.65,
    skyTop: [12, 17, 40],
    skyMid: [18, 24, 52],
    skyHorizon: [28, 31, 58],
    duskBlush: [44, 42, 68],
    hillBack: [15, 18, 38],
    hillFront: [9, 11, 25],
    moonLit: [212, 204, 184],
    moonShadow: [16, 21, 42],
    moonHalo: [166, 160, 144],
    dialRing: [17, 22, 42],
    dialMetal: [162, 150, 124],
    textPrimary: [206, 200, 186],
    textMuted: [136, 140, 158],
  },
  {
    at: 0.92,
    skyTop: [7, 10, 26],
    skyMid: [11, 15, 34],
    skyHorizon: [17, 20, 40],
    duskBlush: [22, 24, 44],
    hillBack: [10, 12, 26],
    hillFront: [6, 8, 18],
    moonLit: [194, 186, 168],
    moonShadow: [10, 13, 28],
    moonHalo: [142, 138, 124],
    dialRing: [12, 15, 30],
    dialMetal: [138, 128, 108],
    textPrimary: [190, 184, 172],
    textMuted: [116, 120, 138],
  },
  {
    at: 1.15,
    skyTop: [4, 6, 16],
    skyMid: [6, 9, 22],
    skyHorizon: [11, 13, 28],
    duskBlush: [14, 15, 30],
    hillBack: [6, 8, 18],
    hillFront: [4, 5, 12],
    moonLit: [182, 174, 158],
    moonShadow: [7, 9, 20],
    moonHalo: [128, 124, 114],
    dialRing: [9, 11, 22],
    dialMetal: [124, 116, 98],
    textPrimary: [182, 176, 164],
    textMuted: [106, 110, 126],
  },
];

const PALETTE_KEYS = [
  'skyTop',
  'skyMid',
  'skyHorizon',
  'duskBlush',
  'hillBack',
  'hillFront',
  'moonLit',
  'moonShadow',
  'moonHalo',
  'dialRing',
  'dialMetal',
  'textPrimary',
  'textMuted',
];

/** Sample the smooth nocturnal palette at any dimming level t in [0, 1.15]. */
export function sampleNightPalette(level) {
  const t = clamp(level, 0, 1.15);
  let lower = NIGHT_STOPS[0];
  let upper = NIGHT_STOPS[NIGHT_STOPS.length - 1];
  for (let i = 0; i < NIGHT_STOPS.length - 1; i += 1) {
    if (t >= NIGHT_STOPS[i].at && t <= NIGHT_STOPS[i + 1].at) {
      lower = NIGHT_STOPS[i];
      upper = NIGHT_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, upper.at - lower.at);
  const localT = smoothstep(0, 1, (t - lower.at) / span);
  const palette = {};
  for (let i = 0; i < PALETTE_KEYS.length; i += 1) {
    const key = PALETTE_KEYS[i];
    palette[key] = mixRgb(lower[key], upper[key], localT);
  }
  return palette;
}

/**
 * Compute every atmospheric dimming parameter from continuous session progress (0..1)
 * plus optional extra descent (0..0.15) during the closing breathing cue.
 */
export function computeDimmingState(progress, closingDescent = 0) {
  const p = clamp(progress, 0, 1);
  const level = clamp(p + closingDescent, 0, 1.15);
  const palette = sampleNightPalette(level);

  // Stars emerge gently as twilight deepens, peak near mid-session, then soften toward sleep.
  const starFadeIn = smoothstep(0.0, 0.44, p);
  const starFadeOut = smoothstep(0.55, 1.15, level);
  const starVisibility = lerp(0.28, 0.94, starFadeIn) * lerp(1.0, 0.34, starFadeOut);

  return {
    progress: p,
    level,
    palette,
    duskBlushAlpha: lerp(0.46, 0.0, smoothstep(0.0, 0.72, p)),
    cloudAlpha: lerp(0.36, 0.065, smoothstep(0.0, 1.05, level)),
    starVisibility,
    moonGlowAlpha: lerp(0.48, 0.2, smoothstep(0.0, 1.1, level)),
    moonGlowScale: lerp(2.5, 1.72, smoothstep(0.0, 1.0, p)),
    vignetteAlpha: lerp(0.14, 0.74, smoothstep(0.0, 1.15, level)),
    cottageCandleAlpha: lerp(0.92, 0.05, smoothstep(0.08, 0.96, p)),
    pieceGlowScale: lerp(1.0, 0.68, smoothstep(0.0, 1.0, p)),
    dialEngravingAlpha: lerp(0.64, 0.36, smoothstep(0.0, 1.1, level)),
    // Soft low-contrast veil deepens gradually so the canvas dims as one whole room.
    roomDimAlpha: lerp(0.0, 0.24, smoothstep(0.15, 1.15, level)),
  };
}
