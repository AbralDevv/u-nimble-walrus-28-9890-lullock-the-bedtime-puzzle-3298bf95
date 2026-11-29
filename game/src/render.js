// Canvas 2D renderer for Lullock: renders the dimming night sky, textured waxing moon dial
// with engraved brass ring and carved hollows, eight animated dream pieces, gossamer alignment
// threads, minimal 8-dot + audio HUD, quiet title overlay, and the closing three-breath halo.

import {
  BREATHING,
  PHASE_BLOOM,
  PHASE_BREATHE,
  PHASE_GOODNIGHT,
  PHASE_PLAY,
  PHASE_TITLE,
  PIECE_COUNT,
  computeLayout,
} from './config.js';
import { clamp, computeDimmingState, lerp, rgbCss, rgbaCss, smoothstep } from './dimming.js';
import { drawDreamPiece, drawHollowGlyph } from './pieces.js';
import { createRandom, seededRange } from './random.js';
import { createSkyBackdrop } from './sky.js';

const SERIF = 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif';
const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';

function createMoonCraters(seed) {
  const random = createRandom((seed ^ 0x9e3779) | 0);
  // Hand-curated non-overlapping lunar maria & gentle craters with subtle seeded jitter.
  const anchors = [
    [-0.38, -0.26, 0.22],
    [-0.12, -0.48, 0.16],
    [-0.46, 0.18, 0.19],
    [-0.08, 0.16, 0.24],
    [0.28, -0.22, 0.20],
    [0.36, 0.26, 0.17],
    [-0.24, 0.52, 0.13],
    [0.14, 0.56, 0.11],
    [-0.64, -0.06, 0.12],
    [0.52, -0.02, 0.12],
    [0.06, -0.14, 0.10],
  ];
  return anchors.map(([ax, ay, ar]) => ({
    nx: ax + seededRange(random, -0.04, 0.04),
    ny: ay + seededRange(random, -0.04, 0.04),
    nr: ar * seededRange(random, 0.88, 1.12),
    shade: seededRange(random, 0.07, 0.14),
  }));
}

/** Screen-space coordinates of a dream piece (drifting, smoothly gliding inward, or settled). */
export function getPieceScreenPosition(piece, layout, dialAngle) {
  const bob = Math.sin(piece.bobPhase) * layout.unit * 0.011;
  const orbitR = lerp(layout.orbitMin, layout.orbitMax, piece.orbitTier) + bob;

  if (piece.state === 'settled') {
    const a = dialAngle + piece.hollowAngle;
    return {
      x: layout.cx + Math.cos(a) * layout.ringRadius,
      y: layout.cy + Math.sin(a) * layout.ringRadius,
      radius: layout.ringRadius,
    };
  }

  if (piece.state === 'settling') {
    const startR = lerp(layout.orbitMin, layout.orbitMax, piece.settleStartTier);
    const ease = smoothstep(0, 1, piece.settleProgress);
    const r = lerp(startR, layout.ringRadius, ease);
    return {
      x: layout.cx + Math.cos(piece.angle) * r,
      y: layout.cy + Math.sin(piece.angle) * r,
      radius: r,
    };
  }

  // Slight gentle pull toward the ring as resonance rises.
  const r = orbitR - (piece.resonance || 0) * layout.unit * 0.02;
  return {
    x: layout.cx + Math.cos(piece.angle) * r,
    y: layout.cy + Math.sin(piece.angle) * r,
    radius: r,
  };
}

export function createRenderer(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const sky = createSkyBackdrop(seed);
  const craters = createMoonCraters(seed);

  let width = 1280;
  let height = 720;
  let layout = computeLayout(width, height);

  function syncCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(320, Math.round(canvas.clientWidth || window.innerWidth || 1280));
    const cssH = Math.max(240, Math.round(canvas.clientHeight || window.innerHeight || 720));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH || width !== cssW || height !== cssH) {
      canvas.width = targetW;
      canvas.height = targetH;
      width = cssW;
      height = cssH;
      layout = computeLayout(width, height);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return layout;
  }

  function drawAmbientMotes(state, dimming) {
    const { cx, cy, unit } = layout;
    for (let i = 0; i < state.motes.length; i += 1) {
      const m = state.motes[i];
      const r = m.radiusNorm * unit + Math.sin(m.bobPhase) * unit * 0.012;
      const x = cx + Math.cos(m.angle) * r;
      const y = cy + Math.sin(m.angle) * r;
      const alpha = (0.14 + 0.14 * Math.sin(m.bobPhase * 1.3)) * dimming.pieceGlowScale;
      const color = m.warmth > 0.5 ? [246, 228, 178] : [206, 218, 244];
      ctx.fillStyle = rgbaCss(color, alpha);
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMoonDisc(state, dimming) {
    const { cx, cy, moonRadius } = layout;
    const { moonLit, moonShadow, moonHalo } = dimming.palette;

    // 1. Soft atmospheric lunar halo behind the dial
    const haloR = moonRadius * dimming.moonGlowScale;
    const halo = ctx.createRadialGradient(cx, cy, moonRadius * 0.35, cx, cy, haloR);
    halo.addColorStop(0, rgbaCss(moonHalo, dimming.moonGlowAlpha));
    halo.addColorStop(0.52, rgbaCss(moonHalo, dimming.moonGlowAlpha * 0.34));
    halo.addColorStop(1, rgbaCss(moonHalo, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Moon sphere (dark earthshine hemisphere + waxing lit crescent-to-full face)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34); // Gentle cradled bedtime crescent tilt

    ctx.beginPath();
    ctx.arc(0, 0, moonRadius, 0, Math.PI * 2);
    ctx.clip();

    // Subtle shaded earthshine base
    const shadowGrad = ctx.createRadialGradient(
      -moonRadius * 0.3,
      -moonRadius * 0.25,
      moonRadius * 0.1,
      0,
      0,
      moonRadius * 1.1,
    );
    shadowGrad.addColorStop(0, rgbaCss(moonShadow, 0.96));
    shadowGrad.addColorStop(1, rgbaCss(dimming.palette.skyTop, 0.98));
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(-moonRadius, -moonRadius, moonRadius * 2, moonRadius * 2);

    // Waxing crescent -> gibbous -> full moon lit limb (spherical terminator projection)
    const phase = clamp(state.moonPhase, 0.16, 1.0);
    const litGrad = ctx.createRadialGradient(
      -moonRadius * 0.32,
      -moonRadius * 0.24,
      moonRadius * 0.08,
      0,
      0,
      moonRadius * 1.12,
    );
    litGrad.addColorStop(0, rgbCss(moonLit));
    litGrad.addColorStop(0.78, rgbaCss(moonLit, 0.95));
    litGrad.addColorStop(1, rgbaCss(moonHalo, 0.86));

    // Exact spherical waxing terminator: x(y) = -cos(phase * PI) * sqrt(R^2 - y^2)
    const termScale = -Math.cos(phase * Math.PI); // -1 (new) -> 0 (half) -> +1 (full)
    ctx.save();
    ctx.beginPath();
    const steps = 64;
    // Left outer circular arc from bottom pole (PI/2) through left (-R,0) to top pole (3*PI/2)
    ctx.arc(0, 0, moonRadius, Math.PI * 0.5, Math.PI * 1.5, false);
    // Smooth spherical terminator curve from top pole (y = -R) down to bottom pole (y = +R)
    for (let i = 0; i <= steps; i += 1) {
      const theta = -Math.PI * 0.5 + (i / steps) * Math.PI;
      const x = Math.cos(theta) * moonRadius * termScale;
      const y = Math.sin(theta) * moonRadius;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = litGrad;
    ctx.fill();

    // Soft hand-painted watercolor lunar maria clipped cleanly inside the lit face
    ctx.clip();
    for (let i = 0; i < craters.length; i += 1) {
      const c = craters[i];
      const cr = c.nr * moonRadius;
      const gx = c.nx * moonRadius;
      const gy = c.ny * moonRadius;
      const wash = ctx.createRadialGradient(gx - cr * 0.18, gy - cr * 0.18, cr * 0.08, gx, gy, cr);
      wash.addColorStop(0, `rgba(98, 92, 118, ${(c.shade * 0.85).toFixed(3)})`);
      wash.addColorStop(0.72, `rgba(88, 84, 110, ${(c.shade * 0.52).toFixed(3)})`);
      wash.addColorStop(1, 'rgba(88, 84, 110, 0)');
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.arc(gx, gy, cr, 0, Math.PI * 2);
      ctx.fill();

      // Delicate crescent rim sheen on the larger maria
      if (c.nr > 0.15) {
        ctx.beginPath();
        ctx.arc(gx, gy, cr * 0.78, Math.PI * 0.85, Math.PI * 1.7);
        ctx.strokeStyle = 'rgba(255, 250, 238, 0.12)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }

    // Subtle twilight shadow softening along the terminator edge
    if (phase < 0.96) {
      const softTerm = ctx.createLinearGradient(
        moonRadius * termScale - moonRadius * 0.22,
        0,
        moonRadius * termScale + moonRadius * 0.06,
        0,
      );
      softTerm.addColorStop(0, 'rgba(20, 24, 48, 0)');
      softTerm.addColorStop(1, 'rgba(20, 24, 48, 0.24)');
      ctx.fillStyle = softTerm;
      ctx.fillRect(-moonRadius, -moonRadius, moonRadius * 2, moonRadius * 2);
    }
    ctx.restore();

    // Soft outer rim hairline around moon sphere
    ctx.beginPath();
    ctx.arc(0, 0, moonRadius - 0.6, 0, Math.PI * 2);
    ctx.strokeStyle = rgbaCss(dimming.palette.dialMetal, 0.28);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawMoonDial(state, dimming) {
    const { cx, cy, ringInner, ringRadius, ringOuter, hollowRadius } = layout;
    const { dialRing, dialMetal, skyTop } = dimming.palette;
    const engAlpha = dimming.dialEngravingAlpha;

    // Subtle orbital path hairlines outside the dial so pieces feel part of one celestial instrument.
    ctx.save();
    ctx.setLineDash([2, 8]);
    ctx.strokeStyle = rgbaCss(dialMetal, engAlpha * 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, lerp(layout.orbitMin, layout.orbitMax, 0.25), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, lerp(layout.orbitMin, layout.orbitMax, 0.75), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Recessed slate-indigo astrolabe bezel ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, ringOuter, 0, Math.PI * 2);
    ctx.arc(cx, cy, ringInner, 0, Math.PI * 2, true);
    ctx.fillStyle = rgbaCss(dialRing, 0.78);
    ctx.fill();

    // Double brushed-brass outer & inner bezel rims
    ctx.strokeStyle = rgbaCss(dialMetal, engAlpha * 0.75);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, ringOuter, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgbaCss(dialMetal, engAlpha * 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, ringInner, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved astronomical degree ticks rotating gently with the dial
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.dialAngle);
    for (let i = 0; i < 72; i += 1) {
      if (i % 9 === 0) continue; // Keep space clean around the 8 carved hollows
      const a = (i / 72) * Math.PI * 2;
      const major = i % 3 === 0;
      const r0 = ringOuter - (major ? 7 : 4);
      const r1 = ringOuter - 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.strokeStyle = rgbaCss(dialMetal, engAlpha * (major ? 0.52 : 0.26));
      ctx.lineWidth = major ? 1.1 : 0.8;
      ctx.stroke();
    }
    ctx.restore();

    // Luminous filigree arcs connecting settled hollows along the ring
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      const next = state.pieces[(i + 1) % state.pieces.length];
      if (piece.state === 'settled' && next.state === 'settled') {
        const a0 = state.dialAngle + piece.hollowAngle;
        const a1 = a0 + Math.PI * 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, a0 + 0.17, a1 - 0.17);
        ctx.strokeStyle = rgbaCss(dialMetal, engAlpha * 0.65);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Eight carved recessed hollows on the moon ring
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      const ha = state.dialAngle + piece.hollowAngle;
      const hx = cx + Math.cos(ha) * ringRadius;
      const hy = cy + Math.sin(ha) * ringRadius;
      const res = piece.state === 'drifting' ? piece.resonance : 0;

      // Subtle warm glow behind the hollow when its piece resonates or has settled
      if (res > 0.04 || piece.state === 'settled') {
        const glowAmt = piece.state === 'settled' ? 0.28 * dimming.pieceGlowScale : res * 0.42;
        const hg = ctx.createRadialGradient(hx, hy, hollowRadius * 0.2, hx, hy, hollowRadius * 1.9);
        hg.addColorStop(0, rgbaCss(piece.accent, glowAmt));
        hg.addColorStop(1, rgbaCss(piece.accent, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, hollowRadius * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Recessed dark slate niche circle
      ctx.beginPath();
      ctx.arc(hx, hy, hollowRadius, 0, Math.PI * 2);
      ctx.fillStyle = rgbaCss(skyTop, piece.state === 'settled' ? 0.52 : 0.72);
      ctx.fill();
      ctx.strokeStyle =
        piece.state === 'settled'
          ? rgbaCss(piece.accent, 0.56 * dimming.pieceGlowScale)
          : rgbaCss(dialMetal, clamp(engAlpha * 0.52 + res * 0.45, 0.2, 0.92));
      ctx.lineWidth = piece.state === 'settled' || res > 0.2 ? 1.5 : 1.05;
      ctx.stroke();

      if (piece.state !== 'settled') {
        drawHollowGlyph(ctx, piece.id, hx, hy, hollowRadius, res, engAlpha, piece.accent);
      }
    }

    // Soft watercolor ripples emitted whenever a piece settles into its hollow
    for (let i = 0; i < state.ripples.length; i += 1) {
      const rp = state.ripples[i];
      const t = clamp(rp.age / rp.duration, 0, 1);
      const rx = cx + Math.cos(rp.angle) * ringRadius;
      const ry = cy + Math.sin(rp.angle) * ringRadius;
      const rad = hollowRadius * lerp(1.0, 3.6, 1 - Math.pow(1 - t, 2.2));
      const alpha = (1 - t) * (1 - t) * 0.48 * dimming.pieceGlowScale;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.strokeStyle = rgbaCss(rp.accent, alpha);
      ctx.lineWidth = lerp(2.0, 0.7, t);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawDreamPiecesAndThreads(state, dimming) {
    const { cx, cy, ringRadius, pieceScale } = layout;

    // First draw gossamer moonlight resonance arcs for pieces approaching their hollows.
    if (state.phase === PHASE_PLAY) {
      for (let i = 0; i < state.pieces.length; i += 1) {
        const piece = state.pieces[i];
        if (piece.state !== 'drifting' || piece.resonance < 0.06) continue;
        const pos = getPieceScreenPosition(piece, layout, state.dialAngle);
        const ha = state.dialAngle + piece.hollowAngle;
        const hx = cx + Math.cos(ha) * ringRadius;
        const hy = cy + Math.sin(ha) * ringRadius;

        ctx.save();
        ctx.beginPath();
        const midX = (pos.x + hx) * 0.5;
        const midY = (pos.y + hy) * 0.5;
        ctx.moveTo(pos.x, pos.y);
        ctx.quadraticCurveTo(midX, midY, hx, hy);
        ctx.setLineDash([3, 5]);
        ctx.strokeStyle = rgbaCss(piece.accent, piece.resonance * 0.62);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw settled pieces nestled in the ring first, then active drifting/settling pieces on top.
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      if (piece.state !== 'settled') continue;
      const pos = getPieceScreenPosition(piece, layout, state.dialAngle);
      drawDreamPiece(ctx, piece, pos.x, pos.y, pieceScale, dimming, true);
    }

    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      if (piece.state === 'settled') continue;
      const pos = getPieceScreenPosition(piece, layout, state.dialAngle);
      drawDreamPiece(ctx, piece, pos.x, pos.y, pieceScale, dimming, false);
    }
  }

  function drawTitleOverlay(state, dimming) {
    const { cx, cy, unit, moonRadius } = layout;
    const { textPrimary, textMuted, dialMetal, skyTop } = dimming.palette;

    // Gentle feathered dusk cushion tucked slightly into the dark shadow side of the moon
    // so the luminous left crescent shines bright and crisp while framing the serif copy.
    const mistX = cx + moonRadius * 0.22;
    const mistY = cy + unit * 0.012;
    const mist = ctx.createRadialGradient(
      mistX,
      mistY,
      moonRadius * 0.14,
      mistX,
      mistY,
      moonRadius * 0.98,
    );
    mist.addColorStop(0, rgbaCss(skyTop, 0.82));
    mist.addColorStop(0.68, rgbaCss(skyTop, 0.56));
    mist.addColorStop(1, rgbaCss(skyTop, 0));
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(mistX, mistY, moonRadius * 0.98, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title: Lullock
    const tx = cx + unit * 0.02;
    const titleSize = Math.round(clamp(unit * 0.09, 40, 68));
    ctx.font = `400 ${titleSize}px ${SERIF}`;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(14, 18, 42, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeText('Lullock', tx, cy - unit * 0.036);
    ctx.fillStyle = rgbaCss(textPrimary, 0.98);
    ctx.shadowColor = 'rgba(10, 14, 34, 0.9)';
    ctx.shadowBlur = 18;
    ctx.fillText('Lullock', tx, cy - unit * 0.036);

    // Delicate brushed-brass divider hairline
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(tx - unit * 0.068, cy + unit * 0.012);
    ctx.lineTo(tx + unit * 0.068, cy + unit * 0.012);
    ctx.strokeStyle = rgbaCss(dialMetal, 0.52);
    ctx.lineWidth = 1;
    ctx.stroke();

    // One quiet line
    const subSize = Math.round(clamp(unit * 0.025, 14, 18));
    ctx.font = `italic 400 ${subSize}px ${SERIF}`;
    ctx.strokeStyle = 'rgba(14, 18, 42, 0.82)';
    ctx.lineWidth = 3.5;
    ctx.strokeText('a puzzle that dims you to sleep', tx, cy + unit * 0.046);
    ctx.fillStyle = rgbaCss(textPrimary, 0.94);
    ctx.shadowColor = 'rgba(8, 12, 30, 0.95)';
    ctx.shadowBlur = 10;
    ctx.fillText('a puzzle that dims you to sleep', tx, cy + unit * 0.046);

    // Soft invitation pill (legible over the crescent rim, zero harsh flash)
    const invitePulse = 0.86 + 0.14 * Math.sin(state.time * 1.3);
    const inviteSize = Math.round(clamp(unit * 0.02, 12, 15));
    const pillY = cy + unit * 0.112;
    const pillW = Math.max(216, unit * 0.31);
    const pillH = Math.max(28, unit * 0.042);

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(cx - pillW * 0.5, pillY - pillH * 0.5, pillW, pillH, pillH * 0.5);
    ctx.fillStyle = 'rgba(18, 23, 52, 0.78)';
    ctx.fill();
    ctx.strokeStyle = rgbaCss(dialMetal, 0.38);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = `400 ${inviteSize}px ${SANS}`;
    ctx.fillStyle = rgbaCss(textPrimary, invitePulse);
    ctx.fillText('click or press Space to begin', cx, pillY + 0.5);

    ctx.restore();
  }

  function drawBreathingCue(state, dimming) {
    const { cx, cy, unit, moonRadius, restartButton } = layout;
    const { textPrimary, textMuted, moonLit, skyTop } = dimming.palette;

    if (state.phase === PHASE_BLOOM) {
      const f = smoothstep(0, BREATHING.bloomSeconds, state.bloomTimer);
      const glowR = moonRadius * lerp(1.0, 1.55, f);
      const bloom = ctx.createRadialGradient(cx, cy, moonRadius * 0.2, cx, cy, glowR);
      bloom.addColorStop(0, rgbaCss(moonLit, 0.18 * (1 - 0.3 * f)));
      bloom.addColorStop(1, rgbaCss(moonLit, 0));
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (state.phase === PHASE_BREATHE) {
      const b = state.breath;
      const exp = b.expansion; // 0 (exhaled) -> 1 (inhaled)
      const baseR = moonRadius * lerp(0.46, 1.06, exp);

      // Soft hush over the full moon so the luminous expanding breathing circle becomes the serene focus.
      const coreMist = ctx.createRadialGradient(cx, cy, 0, cx, cy, moonRadius * 1.18);
      coreMist.addColorStop(0, rgbaCss(skyTop, 0.86));
      coreMist.addColorStop(0.68, rgbaCss(skyTop, 0.62));
      coreMist.addColorStop(1, rgbaCss(skyTop, 0));
      ctx.fillStyle = coreMist;
      ctx.beginPath();
      ctx.arc(cx, cy, moonRadius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm breathing core glow radiating gently outward with the inhale
      const breathGlow = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 1.48);
      breathGlow.addColorStop(0, rgbaCss([236, 228, 206], 0.22 * lerp(0.5, 1.0, exp)));
      breathGlow.addColorStop(0.6, rgbaCss([216, 212, 198], 0.11 * lerp(0.45, 1.0, exp)));
      breathGlow.addColorStop(1, rgbaCss([216, 212, 198], 0));
      ctx.fillStyle = breathGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Three layered concentric luminous breath rings expanding and contracting smoothly.
      for (let layer = 2; layer >= 0; layer -= 1) {
        const ringR = baseR * (1 + layer * 0.16);
        const fillA = (0.15 - layer * 0.04) * lerp(0.55, 1.0, exp);
        const strokeA = (0.76 - layer * 0.22) * lerp(0.55, 1.0, exp);

        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.fillStyle = rgbaCss(moonLit, fillA);
        ctx.fill();
        ctx.strokeStyle = rgbaCss([242, 234, 212], strokeA);
        ctx.lineWidth = layer === 0 ? 2.1 : 1.1;
        ctx.stroke();
      }

      // Delicate slow-breath pacing arc gliding gently along the main circle
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        baseR,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * clamp(b.cycleFraction, 0.03, 1),
      );
      ctx.strokeStyle = rgbaCss([252, 240, 208], 0.92);
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Quiet centered breathing prompt: "breathe in…" / "breathe out…"
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cueSize = Math.round(clamp(unit * 0.052, 26, 40));
      ctx.font = `italic 400 ${cueSize}px ${SERIF}`;
      ctx.fillStyle = rgbaCss([240, 235, 222], 0.96);
      ctx.shadowColor = 'rgba(2, 4, 12, 0.9)';
      ctx.shadowBlur = 16;
      ctx.fillText(b.label, cx, cy);

      // Three gentle breath petals beneath the dial (marking breaths 1, 2, 3 without clinical clutter)
      const dotsY = cy + layout.ringOuter + unit * 0.068;
      const gap = Math.max(18, unit * 0.03);
      for (let i = 0; i < BREATHING.totalBreaths; i += 1) {
        const dx = cx + (i - 1) * gap;
        const active = i === b.cycleIndex;
        const done = i < b.cycleIndex;
        ctx.beginPath();
        ctx.arc(dx, dotsY, active ? 5.0 : 3.8, 0, Math.PI * 2);
        if (done || active) {
          ctx.fillStyle = rgbaCss([236, 228, 206], active ? 0.92 : 0.52);
          ctx.fill();
        } else {
          ctx.strokeStyle = rgbaCss([186, 188, 204], 0.62);
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }

      const capSize = Math.round(clamp(unit * 0.022, 12, 16));
      ctx.font = `400 ${capSize}px ${SANS}`;
      ctx.fillStyle = rgbaCss([184, 186, 202], 0.86);
      ctx.shadowBlur = 8;
      ctx.fillText('three slow breaths', cx, dotsY + unit * 0.038);
      ctx.restore();
      return;
    }

    if (state.phase === PHASE_GOODNIGHT) {
      const fade = smoothstep(0, 1, state.goodNightFade);

      // Quiet centered ember mist
      const mist = ctx.createRadialGradient(cx, cy, 0, cx, cy, moonRadius * 1.15);
      mist.addColorStop(0, rgbaCss(skyTop, 0.82 * fade));
      mist.addColorStop(0.72, rgbaCss(skyTop, 0.48 * fade));
      mist.addColorStop(1, rgbaCss(skyTop, 0));
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(cx, cy, moonRadius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Tiny resting breath circle ember
      ctx.beginPath();
      ctx.arc(cx, cy - unit * 0.07, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = rgbaCss(moonLit, 0.55 * fade);
      ctx.fill();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const titleSize = Math.round(clamp(unit * 0.062, 28, 48));
      ctx.font = `400 ${titleSize}px ${SERIF}`;
      ctx.fillStyle = rgbaCss(textPrimary, 0.92 * fade);
      ctx.shadowColor = 'rgba(2, 4, 12, 0.8)';
      ctx.shadowBlur = 16;
      ctx.fillText('Good night.', cx, cy + unit * 0.005);

      // Soft, unhurried "begin again" pill (R key or click)
      const btn = restartButton;
      const btnY = cy + layout.ringOuter + unit * 0.085;
      btn.y = btnY;
      const bw = btn.w;
      const bh = btn.h;
      const radius = bh * 0.5;

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.roundRect(btn.x - bw * 0.5, btnY - bh * 0.5, bw, bh, radius);
      ctx.fillStyle = rgbaCss(dimming.palette.dialRing, 0.58 * fade);
      ctx.fill();
      ctx.strokeStyle = rgbaCss(dimming.palette.dialMetal, 0.42 * fade);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      const btnSize = Math.round(clamp(unit * 0.021, 12, 16));
      ctx.font = `400 ${btnSize}px ${SANS}`;
      ctx.fillStyle = rgbaCss(textMuted, 0.9 * fade);
      ctx.fillText('begin again', btn.x, btnY);
      ctx.restore();
    }
  }

  /** Minimal HUD: 8 tiny dots for settled pieces + a small sound on/off toggle (M key). Nothing else. */
  function drawMinimalHud(state, dimming, audioInfo) {
    const { cx, hudMargin, muteButton } = layout;
    const { dialMetal, moonLit, textMuted } = dimming.palette;

    // 1. Eight tiny dots at top center showing settled pieces (shown during active session & closing)
    if (state.phase !== PHASE_TITLE) {
      const dotGap = Math.max(14, layout.unit * 0.024);
      const startX = cx - ((PIECE_COUNT - 1) * dotGap) * 0.5;
      const dotY = hudMargin + 10;

      for (let i = 0; i < PIECE_COUNT; i += 1) {
        const dx = startX + i * dotGap;
        const settled = i < state.settledCount;
        ctx.beginPath();
        ctx.arc(dx, dotY, settled ? 3.8 : 3.0, 0, Math.PI * 2);
        if (settled) {
          ctx.fillStyle = rgbaCss(moonLit, lerp(0.88, 0.62, dimming.progress));
          ctx.fill();
        } else {
          ctx.strokeStyle = rgbaCss(dialMetal, lerp(0.55, 0.34, dimming.progress));
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }
      }
    }

    // 2. Small sound on/off toggle (M key) in the top-right corner
    const { x: mx, y: my, r: mr } = muteButton;
    const muted = audioInfo ? audioInfo.muted : false;
    const loudness = audioInfo ? audioInfo.loudness : lerp(1.0, 0.25, dimming.progress);

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = rgbaCss(dimming.palette.dialRing, 0.45);
    ctx.fill();
    ctx.strokeStyle = rgbaCss(dialMetal, lerp(0.45, 0.26, dimming.progress));
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Hand-drawn minimal speaker silhouette
    const iconColor = rgbaCss(muted ? textMuted : moonLit, muted ? 0.52 : lerp(0.84, 0.58, dimming.progress));
    ctx.fillStyle = iconColor;
    ctx.strokeStyle = iconColor;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(mx - 8, my - 3);
    ctx.lineTo(mx - 4, my - 3);
    ctx.lineTo(mx + 1, my - 7);
    ctx.lineTo(mx + 1, my + 7);
    ctx.lineTo(mx - 4, my + 3);
    ctx.lineTo(mx - 8, my + 3);
    ctx.closePath();
    ctx.fill();

    if (muted) {
      ctx.beginPath();
      ctx.moveTo(mx + 4, my - 4);
      ctx.lineTo(mx + 10, my + 4);
      ctx.moveTo(mx + 10, my - 4);
      ctx.lineTo(mx + 4, my + 4);
      ctx.stroke();
    } else {
      // Three quiet sound arcs softly diminishing (3 -> 2 -> 1) as the lullaby quiets with progress.
      const arcs = [
        { rad: 4.8, minLoud: 0.0, floor: 0.45 },
        { rad: 8.2, minLoud: 0.46, floor: 0.0 },
        { rad: 11.4, minLoud: 0.76, floor: 0.0 },
      ];
      for (let i = 0; i < arcs.length; i += 1) {
        const arc = arcs[i];
        const vis = Math.max(arc.floor, clamp((loudness - arc.minLoud) / 0.24, 0, 1));
        if (vis <= 0.06) continue;
        ctx.beginPath();
        ctx.arc(mx + 1, my, arc.rad, -0.58, 0.58);
        ctx.strokeStyle = rgbaCss(moonLit, vis * lerp(0.82, 0.58, dimming.progress));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function draw(state, audioInfo = null) {
    syncCanvasSize();
    const dimming = computeDimmingState(state.visualProgress, state.closingDescent);

    sky.drawNightSky(ctx, layout, state.time, dimming);
    drawAmbientMotes(state, dimming);
    drawMoonDisc(state, dimming);
    drawMoonDial(state, dimming);
    drawDreamPiecesAndThreads(state, dimming);

    // Calming radial vignette deepens smoothly across the session
    sky.drawSleepVignette(ctx, layout, dimming);

    if (state.phase === PHASE_TITLE) {
      drawTitleOverlay(state, dimming);
    } else if (
      state.phase === PHASE_BLOOM ||
      state.phase === PHASE_BREATHE ||
      state.phase === PHASE_GOODNIGHT
    ) {
      drawBreathingCue(state, dimming);
    }

    drawMinimalHud(state, dimming, audioInfo);
  }

  return {
    draw,
    getLayout: () => layout,
  };
}
