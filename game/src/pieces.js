// The eight dream pieces, each a small vector shape drawn inside a 30px circle.
const SHAPES = {
  star: (c) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 15 : 6.5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      i === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
  },
  cloud: (c) => {
    c.beginPath();
    c.arc(-6, 2, 7.5, 0, Math.PI * 2);
    c.arc(2, -3, 9.5, 0, Math.PI * 2);
    c.arc(9, 3, 6.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-13, 8);
    c.lineTo(14, 8);
    c.lineWidth = 3;
    c.stroke();
  },
  moth: (c) => {
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-17, -13, -15, 2);
    c.quadraticCurveTo(-12, 11, 0, 4);
    c.quadraticCurveTo(12, 11, 15, 2);
    c.quadraticCurveTo(17, -13, 0, 0);
    c.fill();
    c.beginPath();
    c.moveTo(0, -6);
    c.lineTo(-4, -14);
    c.moveTo(0, -6);
    c.lineTo(4, -14);
    c.lineWidth = 1.6;
    c.stroke();
  },
  key: (c) => {
    c.beginPath();
    c.arc(0, -7, 6, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, -1);
    c.lineTo(0, 14);
    c.moveTo(0, 8);
    c.lineTo(6, 8);
    c.moveTo(0, 12);
    c.lineTo(5, 12);
    c.stroke();
  },
  feather: (c) => {
    c.beginPath();
    c.moveTo(2, -14);
    c.quadraticCurveTo(-13, 0, -3, 14);
    c.quadraticCurveTo(11, 1, 2, -14);
    c.fill();
    c.beginPath();
    c.moveTo(1, -13);
    c.lineTo(-2, 15);
    c.lineWidth = 1.4;
    c.stroke();
  },
  shell: (c) => {
    c.beginPath();
    c.arc(0, 4, 14, Math.PI, 0);
    c.closePath();
    c.fill();
    c.lineWidth = 1.3;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(0, 4);
      c.lineTo(i * 6.4, -10);
      c.stroke();
    }
  },
  firefly: (c) => {
    c.beginPath();
    c.arc(0, 0, 4.4, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.42;
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 3, -2);
      c.quadraticCurveTo(s * 12, -9, s * 7, -1);
      c.stroke();
    }
  },
  boat: (c) => {
    c.beginPath();
    c.moveTo(-14, 2);
    c.lineTo(14, 2);
    c.lineTo(8, 10);
    c.lineTo(-8, 10);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(0, 1);
    c.lineTo(-10, 1);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(0, -10);
    c.lineTo(9, 1);
    c.lineTo(0, 1);
    c.closePath();
    c.fill();
  },
};

export function drawPiece(ctx, name, x, y, scale, fill, stroke) {
  const shape = SHAPES[name];
  if (!shape) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke ?? fill;
  shape(ctx);
  ctx.restore();
}

// A settled piece: warm glow blooming out of its hollow, then the shape itself.
export function drawSettledPiece(ctx, name, x, y, t, hue = '#ffe3ad') {
  const pulse = 0.5 + 0.14 * Math.sin(t * 1.2 + x * 0.05);
  const g = ctx.createRadialGradient(x, y, 2, x, y, 40);
  g.addColorStop(0, `rgba(255,222,166,${pulse * 0.8})`);
  g.addColorStop(0.55, `rgba(255,205,140,${pulse * 0.28})`);
  g.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 40, 0, Math.PI * 2);
  ctx.fill();
  drawPiece(ctx, name, x, y, 0.92, hue, 'rgba(90,64,34,0.5)');
}

// A piece still in flight, with a dotted trail toward the notch it belongs to.
export function drawFloatingPiece(ctx, name, x, y, tx, ty, t) {
  const steps = 9;
  for (let i = 1; i <= steps; i++) {
    const k = i / (steps + 1);
    const px = x + (tx - x) * k;
    const py = y + (ty - y) * k - Math.sin(k * Math.PI) * 22;
    ctx.globalAlpha = 0.5 * (1 - k) + 0.1;
    ctx.fillStyle = '#ffe9c0';
    ctx.beginPath();
    ctx.arc(px, py, 1.7 + (1 - k) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const bob = Math.sin(t * 1.6) * 3;
  const g = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 34);
  g.addColorStop(0, 'rgba(255,238,204,0.45)');
  g.addColorStop(1, 'rgba(255,238,204,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y + bob, 34, 0, Math.PI * 2);
  ctx.fill();
  drawPiece(ctx, name, x, y + bob, 1.05, '#ffeecd', 'rgba(120,88,48,0.55)');
}
