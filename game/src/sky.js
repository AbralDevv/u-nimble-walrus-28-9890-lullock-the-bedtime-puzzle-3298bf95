// The field behind the dial: a graded sky, a fixed seeded star field, hills and one lit cottage.
import { W, H, HORIZON } from './config.js';
import { starField } from './rng.js';

let stars = null;

function ridge(ctx, baseY, amp, step, fill) {
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += step) {
    const y = baseY - Math.sin((x / W) * Math.PI * 2.1 + 0.6) * amp - Math.sin((x / W) * 9.4) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawSky(ctx, pal, rng, settled, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.62, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (stars === null) stars = starField(rng, 190);
  const starAlpha = Math.min(1, 0.25 + settled / 8);
  for (const s of stars) {
    const tw = 0.72 + 0.28 * Math.sin(t * 0.5 + s.tw);
    ctx.globalAlpha = s.a * starAlpha * tw;
    ctx.fillStyle = '#f7eeda';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ridge(ctx, HORIZON - 46, 26, 16, pal.hillB);
  ridge(ctx, HORIZON - 4, 18, 12, pal.hillA);

  // One cottage window: warm light kept readable well into the dimming.
  const cx = 214;
  const cy = HORIZON - 26;
  ctx.fillStyle = pal.hillB;
  ctx.fillRect(cx - 26, cy - 8, 52, 26);
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy - 6);
  ctx.lineTo(cx, cy - 34);
  ctx.lineTo(cx + 32, cy - 6);
  ctx.closePath();
  ctx.fillStyle = pal.hillB;
  ctx.fill();
  const lit = 0.35 + 0.65 * pal.candle;
  ctx.globalAlpha = Math.max(0.1, lit);
  const wg = ctx.createRadialGradient(cx + 4, cy + 2, 1, cx + 4, cy + 2, 34);
  wg.addColorStop(0, '#ffdca6');
  wg.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 2, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe4b0';
  ctx.fillRect(cx + 1, cy - 1, 7, 8);
}
