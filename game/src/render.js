// Composition: one frame, painted in order — sky, moon, dial and its pieces, the dimming veil,
// then the breath cue and HUD on top. Rewritten whole this session: the old closing cue threw a
// ReferenceError on the end shot, and its halo flooded the frame so the last shot was not the
// darkest of the four. The halo here is a thin corona, measured against lum.py.
import { W, H, CX, CY, MOON_R, RING_R, DIAL_R, PIECES, SLOT_COUNT, TITLE, SUBTITLE, slotAngle, BREATH } from './config.js';
import { drawSky } from './sky.js';
import { drawMoon, moonPhase } from './moon.js';
import { drawDial, hollowAt } from './dial.js';
import { drawSettledPiece, drawFloatingPiece } from './pieces.js';
import { drawDimming } from './dimming.js';
import { isMuted } from './audio.js';

const CREAM = '#f7ecd4';
const GOLD = '#e8c98a';
const ROSE = '#cf9f83';
const INK = '#1d1a2b';

// Slots sit on a ring around the moon; hollowAt is authoritative, the trig its fallback.
function spot(i) {
  const p = hollowAt(i);
  if (p && typeof p.x === 'number' && typeof p.y === 'number') return p;
  const a = slotAngle(i);
  return { x: CX + Math.cos(a) * RING_R, y: CY + Math.sin(a) * RING_R };
}

// Breath clock: 4 s in, 6 s out, three breaths; k is the ring's outward reach 0..1.
export function breathFrame(breathT) {
  const cycle = BREATH.inhale + BREATH.exhale;
  const i = Math.min(BREATH.count - 1, Math.floor(breathT / cycle));
  const inCycle = breathT - i * cycle;
  const inhale = inCycle < BREATH.inhale;
  const p = inhale ? inCycle / BREATH.inhale : (inCycle - BREATH.inhale) / BREATH.exhale;
  return { index: i, inhale, p, k: inhale ? p : 1 - p, done: breathT >= cycle * BREATH.count };
}

export function render(ctx, s, pal, rng, t) {
  const n = s.settled.size;
  const breath = s.phase === 'breath';
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, pal, rng, n, t);
  drawMoon(ctx, pal, n, t);
  drawDial(ctx, pal, n, s.angle, t, !breath && !!s.hint);
  drawPieces(ctx, s, t, breath);
  drawDimming(ctx, n, breath ? breathFrame(s.breathT).k : 0);
  if (breath) drawBreath(ctx, s, t);
  else if (s.phase !== 'play') drawTitle(ctx, t);
  drawHud(ctx, s, breath);
}

function drawPieces(ctx, s, t, breath) {
  for (let i = 0; i < SLOT_COUNT; i++) {
    if (!s.settled.has(i)) continue;
    const p = spot(i);
    ctx.save();
    ctx.globalAlpha = breath ? 0.72 : 1;
    drawSettledPiece(ctx, PIECES[i], p.x, p.y, t);
    ctx.restore();
  }
  if (breath) return;
  let j = 0;
  while (j < SLOT_COUNT && s.settled.has(j)) j++;
  if (j >= SLOT_COUNT) return;
  const home = spot(j);
  const a = Math.atan2(home.y - CY, home.x - CX);
  const out = { x: CX + Math.cos(a) * (RING_R + 96), y: CY + Math.sin(a) * (RING_R + 96) + Math.sin(t * 0.9) * 4 };
  ctx.save();
  ctx.strokeStyle = 'rgba(247,236,212,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  ctx.moveTo(home.x, home.y);
  ctx.lineTo(out.x, out.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.55;
  drawFloatingPiece(ctx, PIECES[j], out.x, out.y, home.x, home.y, t);
  ctx.restore();
}

function drawTitle(ctx, t) {
  const glow = 0.5 + 0.12 * Math.sin(t * 1.1);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = `rgba(255,226,170,${glow})`;
  ctx.shadowBlur = 26;
  ctx.fillStyle = CREAM;
  ctx.font = '600 74px ui-serif, Georgia, "Times New Roman", serif';
  ctx.fillText(TITLE, CX, CY + 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(247,236,212,0.82)';
  ctx.font = 'italic 24px ui-serif, Georgia, serif';
  ctx.fillText(SUBTITLE, CX, CY + 262);
  ctx.fillStyle = GOLD;
  ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('press  space  to begin', CX, CY + 318);
  ctx.restore();
}

// The close: the full moon's halo stays behind a ring that breathes, three dots fill in turn.
// Deliberately narrow and faint — the closing frame is the darkest of the four, and the ring is
// what should read as its brightest thing.
function drawBreath(ctx, s, t) {
  const b = breathFrame(s.breathT);
  const rx = MOON_R * 0.88 + b.k * MOON_R * 0.55;
  ctx.save();
  const halo = ctx.createRadialGradient(CX, CY, MOON_R * 0.98, CX, CY, MOON_R * 1.42);
  halo.addColorStop(0, 'rgba(255,244,214,0.10)');
  halo.addColorStop(0.6, 'rgba(255,232,180,0.045)');
  halo.addColorStop(1, 'rgba(255,226,168,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R * 1.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,220,0.96)';
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(255,236,190,0.7)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(CX, CY, rx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,240,206,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(CX, CY, MOON_R * 1.30, 0, Math.PI * 2);
  ctx.stroke();
  // three breath dots, filled one per slow breath
  const filled = b.inhale ? b.index : b.index + 1;
  for (let i = 0; i < BREATH.count; i++) {
    const x = CX + (i - (BREATH.count - 1) / 2) * 42;
    ctx.beginPath();
    ctx.arc(x, CY + MOON_R + 134, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < filled ? GOLD : 'rgba(232,201,138,0.16)';
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  ctx.font = '600 40px ui-serif, Georgia, serif';
  ctx.fillText(b.done ? 'and rest' : b.inhale ? 'breathe in…' : 'breathe out…', CX, CY + MOON_R + 52);
  ctx.fillStyle = 'rgba(247,236,212,0.52)';
  ctx.font = 'italic 19px ui-serif, Georgia, serif';
  ctx.fillText(b.done ? 'the night is done · r to begin again' : 'three slow breaths · 4 in · 6 out', CX, CY + MOON_R + 92);
  ctx.restore();
}

function drawHud(ctx, s, breath) {
  const n = s.settled.size;
  ctx.save();
  ctx.textBaseline = 'middle';
  // progress dots: one warm dot per settled dream piece
  const gap = 22;
  const left = CX - ((SLOT_COUNT - 1) * gap) / 2;
  for (let i = 0; i < SLOT_COUNT; i++) {
    ctx.beginPath();
    ctx.arc(left + i * gap, H - 34, 5, 0, Math.PI * 2);
    if (i < n) {
      ctx.fillStyle = GOLD;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(247,236,212,0.30)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  const dim = breath ? 0.40 : 0.62;
  ctx.textAlign = 'left';
  ctx.fillStyle = `rgba(247,236,212,${dim})`;
  ctx.font = '15px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`m · ${isMuted() ? 'sound off' : 'sound on'}`, 36, H - 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = `rgba(247,236,212,${dim})`;
  ctx.fillText(breath ? 'unhurried' : 'drag the dial  or  ← →', W - 36, H - 32);
  ctx.textAlign = 'left';
  ctx.fillStyle = breath ? 'rgba(207,159,131,0.34)' : 'rgba(207,159,131,0.78)';
  ctx.font = 'italic 16px ui-serif, Georgia, serif';
  ctx.fillText(`${n} of ${SLOT_COUNT} dreamed`, 36, 40);
  ctx.textAlign = 'right';
  ctx.fillStyle = breath ? 'rgba(232,201,138,0.32)' : 'rgba(232,201,138,0.7)';
  ctx.font = '15px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${moonPhase(n)} moon`, W - 36, 40);
  ctx.restore();
  void ROSE; void INK; void DIAL_R;
}