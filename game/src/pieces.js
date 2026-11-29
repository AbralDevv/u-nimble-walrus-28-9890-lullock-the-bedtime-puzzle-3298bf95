// Original procedural Canvas 2D artwork for Lullock's eight drifting dream pieces
// (star, cloud, moth, key, feather, shell, firefly, paper boat) and their matching
// carved hollow glyphs on the moon ring. Zero external images or icons.

import { clamp, lerp, rgbaCss } from './dimming.js';

function drawStarShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const pulse = isHollow ? 1 : 1 + 0.045 * Math.sin(idle * 1.4);
  const outer = s * 1.02 * pulse;
  const inner = s * 0.28 * pulse;

  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.1, s * 0.075);
  ctx.stroke();

  if (!isHollow) {
    // Inner compass facet and four faint diagonal pinpoints.
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.42);
    ctx.lineTo(s * 0.16, 0);
    ctx.lineTo(0, s * 0.42);
    ctx.lineTo(-s * 0.16, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.55)';
    ctx.fill();

    for (let i = 0; i < 4; i += 1) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62, s * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 245, 210, 0.55)';
      ctx.fill();
    }
  }
}

function drawCloudShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const driftX = isHollow ? 0 : Math.sin(idle * 0.9) * s * 0.07;
  ctx.save();
  ctx.translate(driftX, s * 0.06);

  ctx.beginPath();
  ctx.moveTo(-s * 0.78, s * 0.28);
  ctx.bezierCurveTo(-s * 1.02, s * 0.26, -s * 0.98, -s * 0.16, -s * 0.58, -s * 0.18);
  ctx.bezierCurveTo(-s * 0.54, -s * 0.62, -s * 0.04, -s * 0.74, s * 0.16, -s * 0.4);
  ctx.bezierCurveTo(s * 0.46, -s * 0.54, s * 0.86, -s * 0.26, s * 0.74, s * 0.04);
  ctx.bezierCurveTo(s * 0.98, s * 0.08, s * 0.96, s * 0.3, s * 0.66, s * 0.3);
  ctx.quadraticCurveTo(0, s * 0.38, -s * 0.78, s * 0.28);
  ctx.closePath();

  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.1, s * 0.075);
  ctx.stroke();

  if (!isHollow) {
    // Soft moonlight highlight rim along upper billows.
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.22);
    ctx.bezierCurveTo(-s * 0.36, -s * 0.52, -s * 0.02, -s * 0.56, s * 0.1, -s * 0.33);
    ctx.strokeStyle = 'rgba(244, 248, 255, 0.52)';
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawMothShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  // Slow unhurried wing-breathing cycle (~5 seconds per breath).
  const wingSpread = isHollow ? 1.0 : lerp(0.84, 1.04, 0.5 + 0.5 * Math.sin(idle * 1.25));

  ctx.save();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * wingSpread, 1);

    // Upper forewing
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.14);
    ctx.bezierCurveTo(s * 0.36, -s * 0.76, s * 1.02, -s * 0.64, s * 0.94, -s * 0.12);
    ctx.bezierCurveTo(s * 0.88, s * 0.14, s * 0.44, s * 0.18, s * 0.08, s * 0.06);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = Math.max(1.0, s * 0.068);
    ctx.stroke();

    // Swallowtail hindwing
    ctx.beginPath();
    ctx.moveTo(s * 0.06, s * 0.04);
    ctx.bezierCurveTo(s * 0.58, s * 0.1, s * 0.68, s * 0.44, s * 0.44, s * 0.62);
    ctx.quadraticCurveTo(s * 0.34, s * 0.86, s * 0.24, s * 0.96);
    ctx.quadraticCurveTo(s * 0.18, s * 0.68, s * 0.04, s * 0.42);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.stroke();

    if (!isHollow) {
      // Delicate lunar eye-spot on forewing.
      ctx.beginPath();
      ctx.arc(s * 0.48, -s * 0.22, s * 0.11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(246, 236, 198, 0.68)';
      ctx.lineWidth = Math.max(0.9, s * 0.055);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Slender moth thorax and feathery antennae.
  ctx.beginPath();
  ctx.ellipse(0, s * 0.02, s * 0.1, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = strokeStyle;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-s * 0.04, -s * 0.28);
  ctx.quadraticCurveTo(-s * 0.18, -s * 0.56, -s * 0.28, -s * 0.58);
  ctx.moveTo(s * 0.04, -s * 0.28);
  ctx.quadraticCurveTo(s * 0.18, -s * 0.56, s * 0.28, -s * 0.58);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.9, s * 0.055);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawKeyShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const sway = isHollow ? -0.45 : -0.45 + Math.sin(idle * 0.95) * 0.08;
  ctx.save();
  ctx.rotate(sway);

  // Ornate circular moon bow at top-left
  ctx.beginPath();
  ctx.arc(-s * 0.44, 0, s * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.2, s * 0.09);
  ctx.stroke();

  // Cutout inside bow
  ctx.beginPath();
  ctx.arc(-s * 0.44, 0, s * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = isHollow ? 'rgba(10, 14, 30, 0.8)' : 'rgba(18, 22, 44, 0.72)';
  ctx.fill();

  // Key shaft and collar ring
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, 0);
  ctx.lineTo(s * 0.84, 0);
  // Twin carved teeth
  ctx.moveTo(s * 0.52, 0);
  ctx.lineTo(s * 0.52, s * 0.28);
  ctx.moveTo(s * 0.74, 0);
  ctx.lineTo(s * 0.74, s * 0.36);
  ctx.lineTo(s * 0.62, s * 0.36);
  // Small collar ridge
  ctx.moveTo(s * 0.08, -s * 0.13);
  ctx.lineTo(s * 0.08, s * 0.13);
  ctx.strokeStyle = fillStyle;
  ctx.lineWidth = Math.max(2.0, s * 0.125);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.0, s * 0.055);
  ctx.stroke();

  ctx.restore();
}

function drawFeatherShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const rock = isHollow ? -0.35 : -0.35 + Math.sin(idle * 0.85) * 0.09;
  ctx.save();
  ctx.rotate(rock);

  // Curved owl feather silhouette with gentle barb notches
  ctx.beginPath();
  ctx.moveTo(-s * 0.78, s * 0.34);
  ctx.bezierCurveTo(-s * 0.55, -s * 0.34, s * 0.18, -s * 0.56, s * 0.86, -s * 0.24);
  ctx.bezierCurveTo(s * 0.52, s * 0.18, s * 0.08, s * 0.38, -s * 0.38, s * 0.28);
  ctx.lineTo(-s * 0.26, s * 0.14);
  ctx.lineTo(-s * 0.52, s * 0.26);
  ctx.closePath();

  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.1, s * 0.072);
  ctx.stroke();

  // Central arching quill stem extending past base
  ctx.beginPath();
  ctx.moveTo(-s * 0.94, s * 0.48);
  ctx.quadraticCurveTo(-s * 0.08, -s * 0.06, s * 0.78, -s * 0.22);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.lineCap = 'round';
  ctx.stroke();

  if (!isHollow) {
    // Subtle soft vane barb lines
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, s * 0.02);
    ctx.lineTo(s * 0.04, -s * 0.24);
    ctx.moveTo(s * 0.14, -s * 0.08);
    ctx.lineTo(s * 0.36, -s * 0.28);
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.42)';
    ctx.lineWidth = Math.max(0.8, s * 0.045);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShellShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const bob = isHollow ? 0 : Math.sin(idle * 1.0) * s * 0.06;
  ctx.save();
  ctx.translate(0, bob);

  // Outer nautilus profile
  ctx.beginPath();
  ctx.moveTo(s * 0.08, s * 0.68);
  ctx.bezierCurveTo(-s * 0.72, s * 0.66, -s * 0.92, -s * 0.18, -s * 0.34, -s * 0.68);
  ctx.bezierCurveTo(s * 0.26, -s * 1.02, s * 0.96, -s * 0.36, s * 0.82, s * 0.34);
  ctx.bezierCurveTo(s * 0.74, s * 0.68, s * 0.34, s * 0.7, s * 0.08, s * 0.68);
  ctx.closePath();

  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.1, s * 0.075);
  ctx.stroke();

  // Logarithmic inner spiral & chamber lines
  ctx.beginPath();
  const turns = 34;
  for (let i = 0; i <= turns; i += 1) {
    const t = i / turns;
    const angle = t * Math.PI * 3.1 - 0.5;
    const r = s * (0.04 + 0.68 * t * t);
    const x = Math.cos(angle) * r * 0.92;
    const y = Math.sin(angle) * r * 0.88 + s * 0.04;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.0, s * 0.065);
  ctx.lineCap = 'round';
  ctx.stroke();

  if (!isHollow) {
    for (let i = 0; i < 4; i += 1) {
      const a = -2.1 + i * 0.88;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.22);
      ctx.lineTo(Math.cos(a) * s * 0.66, Math.sin(a) * s * 0.62);
      ctx.strokeStyle = 'rgba(255, 240, 240, 0.36)';
      ctx.lineWidth = Math.max(0.8, s * 0.045);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFireflyShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const pulse = isHollow ? 0.4 : 0.55 + 0.45 * Math.sin(idle * 2.1);
  const flutter = isHollow ? 0 : Math.sin(idle * 3.2) * 0.07;

  ctx.save();
  ctx.rotate(-0.35);

  if (!isHollow) {
    // Soft warm amber lantern glow around tail.
    const glow = ctx.createRadialGradient(0, s * 0.42, s * 0.05, 0, s * 0.42, s * (0.85 + 0.25 * pulse));
    glow.addColorStop(0, `rgba(255, 224, 140, ${(0.55 * pulse).toFixed(3)})`);
    glow.addColorStop(0.5, `rgba(244, 198, 108, ${(0.22 * pulse).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(244, 198, 108, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, s * 0.42, s * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spread translucent wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(flutter);
    ctx.beginPath();
    ctx.moveTo(s * 0.04, -s * 0.16);
    ctx.bezierCurveTo(s * 0.66, -s * 0.58, s * 0.92, s * 0.04, s * 0.46, s * 0.24);
    ctx.bezierCurveTo(s * 0.26, s * 0.28, s * 0.12, s * 0.06, s * 0.04, -s * 0.16);
    ctx.closePath();
    ctx.fillStyle = isHollow ? fillStyle : 'rgba(222, 228, 240, 0.42)';
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = Math.max(1.0, s * 0.065);
    ctx.stroke();
    ctx.restore();
  }

  // Upper body & head
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.16, s * 0.18, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fillStyle = isHollow ? fillStyle : 'rgba(62, 66, 92, 0.92)';
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.0, s * 0.06);
  ctx.stroke();

  // Glowing lantern abdomen
  ctx.beginPath();
  ctx.ellipse(0, s * 0.36, s * 0.22, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fillStyle = isHollow ? fillStyle : `rgba(255, 226, 146, ${(0.72 + 0.28 * pulse).toFixed(3)})`;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();

  // Delicate antennae
  ctx.beginPath();
  ctx.moveTo(-s * 0.06, -s * 0.42);
  ctx.quadraticCurveTo(-s * 0.2, -s * 0.66, -s * 0.26, -s * 0.72);
  ctx.moveTo(s * 0.06, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.2, -s * 0.66, s * 0.26, -s * 0.72);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.9, s * 0.055);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

function drawBoatShape(ctx, s, idle, fillStyle, strokeStyle, isHollow) {
  const tilt = isHollow ? 0 : Math.sin(idle * 0.9) * 0.08;
  ctx.save();
  ctx.rotate(tilt);

  // Center triangular origami sail
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.66);
  ctx.lineTo(s * 0.46, s * 0.12);
  ctx.lineTo(-s * 0.46, s * 0.12);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1.1, s * 0.072);
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Folded paper hull
  ctx.beginPath();
  ctx.moveTo(-s * 0.88, -s * 0.04);
  ctx.lineTo(-s * 0.46, s * 0.12);
  ctx.lineTo(0, -s * 0.1);
  ctx.lineTo(s * 0.46, s * 0.12);
  ctx.lineTo(s * 0.88, -s * 0.04);
  ctx.lineTo(s * 0.56, s * 0.44);
  ctx.lineTo(-s * 0.56, s * 0.44);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.stroke();

  // Center crease line
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.64);
  ctx.lineTo(0, s * 0.42);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.9, s * 0.055);
  ctx.stroke();

  if (!isHollow) {
    // Quiet hairline water ripple below the hull
    ctx.beginPath();
    ctx.moveTo(-s * 0.64, s * 0.6);
    ctx.quadraticCurveTo(0, s * 0.68, s * 0.64, s * 0.6);
    ctx.strokeStyle = 'rgba(196, 212, 236, 0.36)';
    ctx.lineWidth = Math.max(0.9, s * 0.05);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

const SHAPE_DRAWERS = {
  star: drawStarShape,
  cloud: drawCloudShape,
  moth: drawMothShape,
  key: drawKeyShape,
  feather: drawFeatherShape,
  shell: drawShellShape,
  firefly: drawFireflyShape,
  boat: drawBoatShape,
};

/** Draw the recessed carved silhouette inside a moon-ring hollow. */
export function drawHollowGlyph(ctx, id, x, y, radius, resonance, dimAlpha, accent) {
  const drawer = SHAPE_DRAWERS[id];
  if (!drawer) return;

  ctx.save();
  ctx.translate(x, y);
  const fillAlpha = clamp(0.14 * dimAlpha + resonance * 0.22, 0.06, 0.42);
  const strokeAlpha = clamp(0.36 * dimAlpha + resonance * 0.46, 0.16, 0.82);
  drawer(
    ctx,
    radius * 0.72,
    0,
    rgbaCss(accent, fillAlpha),
    rgbaCss(accent, strokeAlpha),
    true,
  );
  ctx.restore();
}

/** Draw one drifting, settling, or settled dream piece with soft moonlight glow. */
export function drawDreamPiece(ctx, piece, x, y, scale, dimming, settledMode = false) {
  const drawer = SHAPE_DRAWERS[piece.id];
  if (!drawer) return;

  const glowScale = dimming.pieceGlowScale;
  const resonanceBoost = piece.resonance || 0;
  const haloRadius = scale * (settledMode ? 1.55 : 1.75 + resonanceBoost * 0.55);
  const haloAlpha = settledMode
    ? 0.24 * glowScale
    : clamp((0.26 + resonanceBoost * 0.3) * glowScale, 0.12, 0.56);

  ctx.save();
  ctx.translate(x, y);

  // Soft watercolor moonlight halo
  const halo = ctx.createRadialGradient(0, 0, scale * 0.15, 0, 0, haloRadius);
  halo.addColorStop(0, rgbaCss(piece.accent, haloAlpha));
  halo.addColorStop(0.55, rgbaCss(piece.accent, haloAlpha * 0.34));
  halo.addColorStop(1, rgbaCss(piece.accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  const bodyAlpha = settledMode
    ? lerp(0.86, 0.68, dimming.progress)
    : clamp(lerp(0.95, 0.78, dimming.progress) + resonanceBoost * 0.14, 0.68, 0.98);
  const strokeAlpha = settledMode
    ? lerp(0.75, 0.52, dimming.progress)
    : clamp(lerp(0.92, 0.72, dimming.progress), 0.6, 0.96);

  const rimColor = [
    Math.min(255, piece.accent[0] + 18),
    Math.min(255, piece.accent[1] + 18),
    Math.min(255, piece.accent[2] + 14),
  ];

  drawer(
    ctx,
    settledMode ? scale * 0.8 : scale,
    piece.idlePhase,
    rgbaCss(piece.accent, bodyAlpha),
    rgbaCss(rimColor, strokeAlpha),
    false,
  );

  ctx.restore();
}
