// Deterministic randomness: mulberry32, seeded so ?seed=1 renders byte-identically every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small seeded stream with the helpers the scene needs: floats, ranges and ints.
export function makeRng(seedText) {
  const n = Number.parseInt(String(seedText ?? '1'), 10);
  const next = mulberry32(Number.isFinite(n) ? n : 1);
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
  };
}

// Fixed star field built once from the seed: no per-frame randomness in rendering.
export function starField(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng.range(0, 1280),
      y: rng.range(0, 470),
      r: rng.range(0.5, 1.9),
      a: rng.range(0.18, 0.72),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  stars.sort((p, q) => p.r - q.r);
  return stars;
}
