// The moon dial itself: a ring of eight hollows, a turning notch, a curved hint arrow.
import { CX, CY, DIAL_R, RING_R, SLOT_COUNT, slotAngle } from './config.js';

export function hollowAt(i) {
  const a = slotAngle(i);
  return { x: CX + Math.cos(a) * RING_R, y: CY + Math.sin(a) * RING_R, a };
}

export function drawDial(ctx, pal, settled, angle, t, showHint) {
  // Outer plate: low-contrast so the moon stays the brightest thing on it.
  const plate = ctx.createRadialGradient(CX, CY - 60, DIAL_R * 0.2, CX, CY, DIAL_R * 1.25);
  plate.addColorStop(0, 'rgba(255,255,255,0.05)');
  plate.addColorStop(0.72, 'rgba(255,255,255,0.03)');
  plate.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.arc(CX, CY, DIAL_R, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(240,226,201,0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(CX, CY, DIAL_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,226,201,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(CX, CY, RING_R, 0, Math.PI * 2);
  ctx.stroke();

  // Sixty small ticks: a clock face slowed down to a breath.
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2 + angle * 0.35;
    const major = k % 5 === 0;
    const r1 = DIAL_R - (major ? 14 : 7);
    const r2 = DIAL_R - 1;
    ctx.strokeStyle = major ? 'rgba(245,232,206,0.4)' : 'rgba(245,232,206,0.18)';
    ctx.lineWidth = major ? 1.7 : 1;
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1);
    ctx.lineTo(CX + Math.cos(a) * r2, CY + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Eight hollows, each a closed ring; the one under the notch brightens.
  for (let i = 0; i < SLOT_COUNT; i++) {
    const h = hollowAt(i);
    const near = Math.abs(norm(h.a - (angle - Math.PI / 2))) < 0.2;
    ctx.fillStyle = pal.hollow;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = near ? 'rgba(255,232,190,0.62)' : 'rgba(240,226,201,0.3)';
    ctx.lineWidth = near ? 2 : 1.4;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 31, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The notch rides the rim; it is what the player is steering.
  const nx = CX + Math.cos(angle - Math.PI / 2) * (RING_R + 4);
  const ny = CY + Math.sin(angle - Math.PI / 2) * (RING_R + 4);
  ctx.fillStyle = '#ffecc4';
  ctx.beginPath();
  ctx.arc(nx, ny, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 1.4);
  ctx.beginPath();
  ctx.arc(nx, ny, 11, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffecc4';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (showHint) drawHint(ctx, t);
}

// Two curved arrows on the rim: the only instruction the puzzle needs.
function drawHint(ctx, t) {
  const pulse = 0.28 + 0.16 * Math.sin(t * 1.1);
  ctx.strokeStyle = `rgba(255,235,198,${pulse})`;
  ctx.lineWidth = 2.2;
  for (const dir of [1, -1]) {
    const a0 = dir > 0 ? -0.52 : Math.PI + 0.52;
    const a1 = dir > 0 ? 0.52 : Math.PI - 0.52;
    const r = DIAL_R + 16;
    ctx.beginPath();
    ctx.arc(CX, CY, r, a0, a1, dir < 0);
    ctx.stroke();
    const tip = dir > 0 ? a1 : a0;
    const tx = CX + Math.cos(tip) * r;
    const ty = CY + Math.sin(tip) * r;
    const ta = tip + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(ta + 0.5) * 9, ty + Math.sin(ta + 0.5) * 9);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(ta - 0.5) * 9, ty + Math.sin(ta - 0.5) * 9);
    ctx.stroke();
  }
}

function norm(a) {
  let x = a % (Math.PI * 2);
  if (x > Math.PI) x -= Math.PI * 2;
  if (x < -Math.PI) x += Math.PI * 2;
  return x;
}
