// The moon is the progress meter: crescent, then half, then full as the pieces settle.
import { CX, CY, MOON_R } from './config.js';

const CRATERS = [
  { x: -0.36, y: -0.3, r: 0.28, d: 0.1 },
  { x: 0.3, y: -0.42, r: 0.19, d: 0.14 },
  { x: 0.12, y: 0.2, r: 0.32, d: 0.08 },
  { x: -0.44, y: 0.34, r: 0.16, d: 0.16 },
  { x: 0.52, y: 0.16, r: 0.13, d: 0.18 },
  { x: -0.08, y: -0.05, r: 0.11, d: 0.2 },
];

// 0 pieces = waning crescent, 4 = half, 8 = full: lit fraction grows steadily.
export function moonPhase(settled) {
  return 0.16 + (settled / 8) * 0.84;
}

export function drawMoon(ctx, pal, settled, t) {
  const phase = moonPhase(settled);
  const glow = ctx.createRadialGradient(CX, CY, MOON_R * 0.8, CX, CY, MOON_R * 2.1);
  const gi = 0.1 + 0.2 * phase;
  glow.addColorStop(0, `rgba(255,236,198,${gi})`);
  glow.addColorStop(0.55, `rgba(240,205,150,${gi * 0.4})`);
  glow.addColorStop(1, 'rgba(230,190,140,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R, 0, Math.PI * 2);
  ctx.clip();

  const body = ctx.createRadialGradient(CX - MOON_R * 0.3, CY - MOON_R * 0.35, MOON_R * 0.15, CX, CY, MOON_R);
  body.addColorStop(0, '#fff6e2');
  body.addColorStop(0.7, pal.moon);
  body.addColorStop(1, pal.crater);
  ctx.fillStyle = body;
  ctx.fillRect(CX - MOON_R, CY - MOON_R, MOON_R * 2, MOON_R * 2);

  // Craters: soft inner shadow plus a pale lip, so the disc reads as a moon and not a flat oval.
  for (const c of CRATERS) {
    const x = CX + c.x * MOON_R;
    const y = CY + c.y * MOON_R;
    const r = c.r * MOON_R;
    const cg = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r);
    cg.addColorStop(0, `rgba(150,120,86,${0.5 + c.d})`);
    cg.addColorStop(0.7, `rgba(168,138,102,${0.28 + c.d * 0.5})`);
    cg.addColorStop(1, 'rgba(196,166,126,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,245,220,0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, Math.PI * 0.9, Math.PI * 1.95);
    ctx.stroke();
  }

  // The unlit side: a soft shadow sliding off to the right instead of a flat grey plate.
  const shadeX = CX + MOON_R * (1 - phase * 2);
  const sh = ctx.createLinearGradient(CX - MOON_R, 0, CX + MOON_R, 0);
  const edge = (shadeX - (CX - MOON_R)) / (MOON_R * 2);
  sh.addColorStop(0, 'rgba(30,30,48,0)');
  sh.addColorStop(Math.max(0.001, Math.min(0.999, edge - 0.14)), `rgba(34,34,52,${0.86 - phase * 0.5})`);
  sh.addColorStop(1, 'rgba(34,34,52,0.06)');
  ctx.fillStyle = sh;
  ctx.fillRect(CX - MOON_R, CY - MOON_R, MOON_R * 2, MOON_R * 2);
  ctx.restore();

  // Rim: a bright limb keeps the disc from melting into the sky at deep night.
  ctx.strokeStyle = `rgba(255,246,224,${0.3 + 0.3 * phase})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R - 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,236,196,${0.1 + 0.12 * Math.sin(t * 0.6)})`;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R + 4, 0, Math.PI * 2);
  ctx.stroke();
  return phase;
}
