// Procedural storybook night sky backdrop: seeded linen paper grain texture,
// layered starfield that emerges then dims gently with progress, drifting cloud wisps,
// sleeping twilight hillside with a cottage candle that goes out as sleep arrives,
// and the calming radial vignette.

import { clamp, lerp, rgbCss, rgbaCss } from './dimming.js';
import { createRandom, seededRange } from './random.js';

function createPaperGrainCanvas(random) {
  if (typeof document === 'undefined') return null;
  const size = 160;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const gctx = tile.getContext('2d');
  if (!gctx) return null;

  const img = gctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = 180 + Math.floor(random() * 75);
    data[i] = grain;
    data[i + 1] = grain;
    data[i + 2] = Math.min(255, grain + 10);
    data[i + 3] = Math.floor(random() * 14);
  }
  gctx.putImageData(img, 0, 0);
  return tile;
}

export function createSkyBackdrop(seed) {
  const random = createRandom((seed ^ 0x51a7b3) | 0);

  const stars = [];
  for (let i = 0; i < 165; i += 1) {
    const warm = random();
    const color =
      warm < 0.34
        ? [248, 236, 206]
        : warm < 0.72
          ? [226, 232, 246]
          : [204, 214, 242];
    stars.push({
      x: random(),
      y: Math.pow(random(), 1.15) * 0.84,
      size: seededRange(random, 0.55, 2.05),
      baseAlpha: seededRange(random, 0.25, 0.92),
      twinkleRate: seededRange(random, 0.45, 1.35),
      twinklePhase: seededRange(random, 0, Math.PI * 2),
      cross: random() > 0.91,
      color,
    });
  }

  const clouds = [];
  for (let i = 0; i < 8; i += 1) {
    clouds.push({
      x: (i / 8) + seededRange(random, -0.06, 0.06),
      y: seededRange(random, 0.12, 0.78),
      width: seededRange(random, 0.24, 0.44),
      height: seededRange(random, 0.038, 0.078),
      speed: seededRange(random, 0.0014, 0.0032) * (i % 2 === 0 ? 1 : -1),
      puffs: 4 + Math.floor(random() * 2),
      seedOffset: seededRange(random, 0, 6.28),
    });
  }

  const pines = [];
  for (let i = 0; i < 18; i += 1) {
    const px = seededRange(random, 0.03, 0.97);
    // Leave clean room around the cozy cottage at x ~ 0.165
    if (Math.abs(px - 0.165) < 0.045) continue;
    pines.push({
      x: px,
      height: seededRange(random, 0.022, 0.046),
      width: seededRange(random, 0.009, 0.016),
    });
  }

  const grainTile = createPaperGrainCanvas(random);
  let grainPattern = null;

  function hillHeightBack(nx) {
    return (
      0.865 +
      0.032 * Math.sin(nx * Math.PI * 2.1 + 0.6) +
      0.018 * Math.cos(nx * Math.PI * 4.2 - 0.4)
    );
  }

  function hillHeightFront(nx) {
    return (
      0.918 +
      0.024 * Math.sin(nx * Math.PI * 1.8 - 0.7) +
      0.012 * Math.sin(nx * Math.PI * 5.0 + 1.1)
    );
  }

  function drawCloudWisp(ctx, w, h, cloud, time, dimming) {
    const cx = (((cloud.x + time * cloud.speed) % 1.4) + 1.4) % 1.4 - 0.2;
    const x = cx * w;
    const y = cloud.y * h;
    const cw = cloud.width * w;
    const ch = cloud.height * h;

    ctx.save();
    for (let p = 0; p < cloud.puffs; p += 1) {
      const f = cloud.puffs === 1 ? 0.5 : p / (cloud.puffs - 1);
      const px = x + (f - 0.5) * cw * 0.72;
      const py = y + Math.sin(f * Math.PI + cloud.seedOffset) * ch * 0.28;
      const rx = cw * (0.28 + 0.14 * Math.sin(f * Math.PI));
      const ry = ch * (0.65 + 0.35 * Math.sin(f * Math.PI));

      const grad = ctx.createRadialGradient(px, py, rx * 0.05, px, py, rx);
      const alpha = dimming.cloudAlpha * (0.72 + 0.35 * Math.sin(f * Math.PI));
      grad.addColorStop(0, rgbaCss(dimming.palette.duskBlush, alpha * 1.15));
      grad.addColorStop(0.52, rgbaCss(dimming.palette.skyHorizon, alpha * 0.56));
      grad.addColorStop(1, rgbaCss(dimming.palette.skyHorizon, 0));

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSleepingHills(ctx, w, h, time, dimming) {
    const { hillBack, hillFront } = dimming.palette;

    // Distant ridge
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 48; i += 1) {
      const nx = i / 48;
      ctx.lineTo(nx * w, hillHeightBack(nx) * h);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = rgbCss(hillBack);
    ctx.fill();

    // Foreground ridge
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 48; i += 1) {
      const nx = i / 48;
      ctx.lineTo(nx * w, hillHeightFront(nx) * h);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = rgbCss(hillFront);
    ctx.fill();

    // Quiet silhouetted pines on the foreground ridge
    ctx.fillStyle = rgbCss(hillFront);
    for (let i = 0; i < pines.length; i += 1) {
      const pine = pines[i];
      const bx = pine.x * w;
      const by = hillHeightFront(pine.x) * h + 2;
      const ph = pine.height * h;
      const pw = pine.width * w;
      ctx.beginPath();
      ctx.moveTo(bx, by - ph);
      ctx.lineTo(bx + pw, by);
      ctx.lineTo(bx - pw, by);
      ctx.closePath();
      ctx.fill();
    }

    // Distant hillside cottage whose single warm window candle dims softly to sleep.
    const cottageX = 0.165 * w;
    const cottageY = hillHeightFront(0.165) * h + 2;
    const cw = Math.max(18, Math.min(28, w * 0.02));
    const ch = cw * 0.68;

    ctx.fillStyle = rgbCss(hillFront);
    ctx.beginPath();
    ctx.rect(cottageX - cw * 0.5, cottageY - ch, cw, ch + 4);
    ctx.fill();
    // Pitched roof & small chimney
    ctx.beginPath();
    ctx.moveTo(cottageX - cw * 0.64, cottageY - ch);
    ctx.lineTo(cottageX, cottageY - ch * 1.65);
    ctx.lineTo(cottageX + cw * 0.64, cottageY - ch);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cottageX + cw * 0.2, cottageY - ch * 1.62, cw * 0.16, ch * 0.45);

    // Warm dimming cottage window
    const candleFlicker = 0.92 + 0.08 * Math.sin(time * 2.4 + 0.5);
    const candleAlpha = dimming.cottageCandleAlpha * candleFlicker;
    if (candleAlpha > 0.02) {
      const wx = cottageX - cw * 0.14;
      const wy = cottageY - ch * 0.58;
      const glow = ctx.createRadialGradient(wx, wy, 1, wx, wy, cw * 1.45);
      glow.addColorStop(0, `rgba(255, 206, 128, ${(candleAlpha * 0.45).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(244, 178, 96, ${(candleAlpha * 0.14).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(244, 178, 96, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(wx, wy, cw * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 220, 152, ${clamp(candleAlpha, 0, 1).toFixed(3)})`;
      ctx.fillRect(wx - cw * 0.12, wy - ch * 0.18, cw * 0.24, ch * 0.34);
    }
  }

  function drawNightSky(ctx, layout, time, dimming) {
    const { width: w, height: h, cx, cy } = layout;
    const { skyTop, skyMid, skyHorizon, duskBlush } = dimming.palette;

    // 1. Vertical twilight-to-midnight sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, rgbCss(skyTop));
    skyGrad.addColorStop(0.56, rgbCss(skyMid));
    skyGrad.addColorStop(1, rgbCss(skyHorizon));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Warm dusk horizon glow that melts away as the puzzle settles
    if (dimming.duskBlushAlpha > 0.005) {
      const blush = ctx.createRadialGradient(
        w * 0.5,
        h * 0.98,
        h * 0.06,
        w * 0.5,
        h * 0.94,
        Math.max(w * 0.62, h * 0.72),
      );
      blush.addColorStop(0, rgbaCss(duskBlush, dimming.duskBlushAlpha));
      blush.addColorStop(0.5, rgbaCss(duskBlush, dimming.duskBlushAlpha * 0.38));
      blush.addColorStop(1, rgbaCss(duskBlush, 0));
      ctx.fillStyle = blush;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. Layered stars that fade in during dusk and gently dim toward sleep
    const starVis = dimming.starVisibility;
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const sx = s.x * w;
      const sy = s.y * h;
      // Gently clear stars right inside the opaque moon disc center
      const dx = sx - cx;
      const dy = sy - cy;
      if (dx * dx + dy * dy < layout.moonRadius * layout.moonRadius * 1.05) continue;

      const twinkle = 0.64 + 0.36 * Math.sin(time * s.twinkleRate + s.twinklePhase);
      const alpha = clamp(s.baseAlpha * starVis * twinkle, 0, 0.95);
      if (alpha < 0.015) continue;

      ctx.fillStyle = rgbaCss(s.color, alpha);
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();

      if (s.cross && alpha > 0.25) {
        const arm = s.size * 3.1;
        ctx.strokeStyle = rgbaCss(s.color, alpha * 0.42);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }

    // 4. Slow drifting twilight cloud wisps
    for (let i = 0; i < clouds.length; i += 1) {
      drawCloudWisp(ctx, w, h, clouds[i], time, dimming);
    }

    // 5. Sleeping hills & cozy dimming cottage candle
    drawSleepingHills(ctx, w, h, time, dimming);

    // 6. Tactile matte paper grain overlay (removes digital banding)
    if (grainTile) {
      if (!grainPattern) grainPattern = ctx.createPattern(grainTile, 'repeat');
      if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = lerp(0.55, 0.35, dimming.progress);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }

  /** Draw the deepening radial vignette and subtle room-dimming veil on top of the scene. */
  function drawSleepVignette(ctx, layout, dimming) {
    const { width: w, height: h, cx, cy } = layout;
    const inner = Math.min(w, h) * lerp(0.36, 0.25, dimming.progress);
    const outer = Math.hypot(w * 0.54, h * 0.56);
    const vig = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
    vig.addColorStop(0, 'rgba(3, 5, 14, 0)');
    vig.addColorStop(0.62, `rgba(3, 5, 14, ${(dimming.vignetteAlpha * 0.42).toFixed(4)})`);
    vig.addColorStop(1, `rgba(2, 3, 10, ${dimming.vignetteAlpha.toFixed(4)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (dimming.roomDimAlpha > 0.005) {
      ctx.fillStyle = `rgba(3, 4, 12, ${dimming.roomDimAlpha.toFixed(4)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  return {
    drawNightSky,
    drawSleepVignette,
  };
}
