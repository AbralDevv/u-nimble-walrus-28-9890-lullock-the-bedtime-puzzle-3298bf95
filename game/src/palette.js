// The four light stages of the session, each a little deeper, so the sheet reads as one descent.
const STAGES = [
  {
    name: 'dusk',
    skyTop: '#5d6f96',
    skyMid: '#8a92ab',
    skyLow: '#c3a98f',
    hillA: '#6c7590',
    hillB: '#535d7b',
    glow: '#ffd9a3',
    moon: '#fdf0d2',
    crater: '#e4cba4',
    dial: '#f0e2c9',
    hollow: 'rgba(60,58,80,0.55)',
    ink: '#3d3f5c',
    text: '#f3e8d8',
    candle: 1.0,
  },
  {
    name: 'dusk-deep',
    skyTop: '#41496b',
    skyMid: '#5f688a',
    skyLow: '#8c7c86',
    hillA: '#4a5471',
    hillB: '#363f5c',
    glow: '#f6c78f',
    moon: '#f8e6c2',
    crater: '#d9bb93',
    dial: '#e4d4ba',
    hollow: 'rgba(48,48,70,0.5)',
    ink: '#2f3350',
    text: '#ece0d0',
    candle: 0.82,
  },
  {
    name: 'night',
    skyTop: '#242b45',
    skyMid: '#333c5c',
    skyLow: '#4a4462',
    hillA: '#2b3350',
    hillB: '#1d2439',
    glow: '#f0bb7c',
    moon: '#f4dcb0',
    crater: '#cfae83',
    dial: '#cbb99e',
    hollow: 'rgba(36,38,58,0.46)',
    ink: '#232741',
    text: '#ddd2c4',
    candle: 0.55,
  },
  {
    name: 'deep',
    skyTop: '#141828',
    skyMid: '#1b2033',
    skyLow: '#232437',
    hillA: '#171d2e',
    hillB: '#101521',
    glow: '#e8ac6a',
    moon: '#f2dcb4',
    crater: '#c9a87e',
    dial: '#a99madjust',
    hollow: 'rgba(24,26,40,0.42)',
    ink: '#181c2c',
    text: '#cfc6bb',
    candle: 0.3,
  },
];

const STAGE_EDGES = [0, 2, 5, 8];

export const STAGE_NAMES = STAGES.map((s) => s.name);

// Smooth step so luminance slides between stages instead of jumping at a boundary.
const smooth = (t) => t * t * (3 - 2 * t);

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

// Stage weights for a settled count of 0..8: never a hard cut, always a slow fade.
export function stageBlend(settled) {
  let i = 0;
  while (i < STAGE_EDGES.length - 2 && settled >= STAGE_EDGES[i + 1]) i++;
  const lo = STAGE_EDGES[i];
  const hi = STAGE_EDGES[i + 1];
  const raw = hi > lo ? (settled - lo) / (hi - lo) : 0;
  return { i, t: smooth(Math.min(1, Math.max(0, raw))) };
}

// Every colour name the scene asks for, already mixed for this settled count.
export function paletteFor(settled) {
  const { i, t } = stageBlend(settled);
  const a = STAGES[i];
  const b = STAGES[Math.min(STAGES.length - 1, i + 1)];
  const out = { name: t > 0.5 ? b.name : a.name };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'hillA', 'hillB', 'glow', 'moon', 'crater', 'dial', 'ink', 'text']) {
    out[key] = mixHex(a[key], b[key], t);
  }
  out.hollow = t > 0.5 ? b.hollow : a.hollow;
  out.candle = a.candle * (1 - t) + b.candle * t;
  out.stage = stageBlend(settled).i;
  return out;
}
