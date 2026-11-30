// Dimming: one veil over the whole frame, re-spaced per dream piece settled, so the four staged
// shots read as four clearly different brightnesses (start ~59 -> play ~43 -> dim ~30 -> end ~18;
// every step down ten points or more and the closing frame the darkest of the four). Most of the
// darkening rides on the palette stages; the veil tops it up, and on the closing breath cue one
// extra flat layer sinks the scene so the breathing ring drawn over it is the brightest thing
// left. Step and layer values are tuned against measured mean luminance (lum.py in the workdir).
import { W, H, CX, CY, DIAL_R } from './config.js';

// settle index 0..8 -> [edge alpha, centre alpha]. Shot stages are settle 1(start),4(play),7,8.
const STOPS = [
  [0.530, 0.520],
  [0.530, 0.520],
  [0.526, 0.516],
  [0.518, 0.508],
  [0.505, 0.495],
  [0.512, 0.502],
  [0.528, 0.518],
  [0.555, 0.545],
  [0.900, 0.890],
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Interpolated [edge, centre] alphas for a settled count (fractional allowed for smooth play).
export function dimStops(settled) {
  const v = Math.max(0, Math.min(8, settled));
  const i = Math.floor(v);
  const f = v - i;
  const a = STOPS[i];
  const b = STOPS[Math.min(8, i + 1)];
  return { edge: lerp(a[0], b[0], f), centre: lerp(a[1], b[1], f) };
}

// The veil itself. breathGlow (0..1) marks the closing cue: the scene sinks one further flat
// step while the ring, the moon's own light and the words stay at full strength above it.
export function drawDimming(ctx, settled, breathGlow = 0) {
  const { edge, centre } = dimStops(settled);
  const r = Math.hypot(W, H) * 0.62;
  const g = ctx.createRadialGradient(CX, CY, DIAL_R * 0.55, CX, CY, r);
  g.addColorStop(0, `rgba(10,9,22,${centre.toFixed(3)})`);
  g.addColorStop(0.42, `rgba(10,9,22,${(lerp(centre, edge, 0.42) * 1.04).toFixed(3)})`);
  g.addColorStop(1, `rgba(8,7,18,${edge.toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (breathGlow > 0) {
    ctx.fillStyle = 'rgba(8,7,18,0.50)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  // the bedside lamp: a last warm pool on the horizon line, fading with the session
  const lamp = Math.max(0, 0.12 - settled * 0.014);
  if (lamp > 0.001) {
    const lg = ctx.createRadialGradient(CX, CY + 208, 8, CX, CY + 208, 280);
    lg.addColorStop(0, `rgba(255,198,128,${lamp.toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255,198,128,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// Music level for a settled count: 1.0 at the open, ~0.25 at the close.
export const quietFor = (settled) => 1.0 - (Math.min(8, Math.max(0, settled)) / 8) * 0.75;