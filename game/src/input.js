// Every way the player touches the session: Space, arrows, drag, M, R.
import { ROT_MAX, SLOW_ROT } from './config.js';

export function attachInput(s, canvas, hooks) {
  const state = { left: false, right: false, dragging: false, lastA: 0, dragVel: 0 };

  const onKey = (e) => {
    const k = e.key;
    if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
      e.preventDefault();
      hooks.start();
    } else if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      state.left = true;
      hooks.revise?.();
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      state.right = true;
      hooks.revise?.();
    } else if (k === 'm' || k === 'M') {
      e.preventDefault();
      hooks.mute();
    } else if (k === 'r' || k === 'R') {
      e.preventDefault();
      hooks.restart();
    }
  };
  const onUp = (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') state.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') state.right = false;
  };

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1280, y: ((e.clientY - r.top) / r.height) * 720 };
  };
  const onDown = (e) => {
    state.dragging = true;
    state.lastA = Math.atan2(pos(e).y - 344, pos(e).x - 640);
    hooks.revise?.();
  };
  const onMove = (e) => {
    if (!state.dragging) return;
    const a = Math.atan2(pos(e).y - 344, pos(e).x - 640);
    let d = a - state.lastA;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    state.lastA = a;
    s.angle += Math.max(-0.2, Math.min(0.2, d));
    state.dragVel = Math.max(-ROT_MAX, Math.min(ROT_MAX, d / 0.05));
    s.vel = state.dragVel;
  };
  const onUpPtr = () => {
    state.dragging = false;
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onUp);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUpPtr);

  return {
    // Per-frame: arrow keys ease the dial toward the slow cap, never past it.
    tick(dt) {
      const dir = (state.right ? 1 : 0) - (state.left ? 1 : 0);
      if (dir !== 0) {
        s.vel += dir * 1.6 * dt;
        s.vel = Math.max(-ROT_MAX, Math.min(ROT_MAX, s.vel));
      } else if (!state.dragging) {
        s.vel *= Math.max(0, 1 - dt * 2.4);
        if (Math.abs(s.vel) < 0.002) s.vel = 0;
      }
    },
    get rotating() {
      return state.left || state.right || state.dragging;
    },
    get left() {
      return state.left;
    },
    get right() {
      return state.right;
    },
  };
}

export const slowRot = SLOW_ROT;
