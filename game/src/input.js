// Calm keyboard, mouse, touch, and wheel input controller for Lullock.
// Supports gentle circular dragging on the moon dial, Left/Right or A/D slow turns,
// soft click-to-nudge on drifting pieces, Space/click to begin, M mute, and R restart.

import { DIAL, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './config.js';
import { angleDelta } from './puzzle.js';
import { getPieceScreenPosition } from './render.js';

export const ACTION_NONE = 0;
export const ACTION_START = 1 << 0;
export const ACTION_MUTE = 1 << 1;
export const ACTION_RESTART = 1 << 2;

export function createInputController(canvas, getLayout, getState, onNudgePiece, onFirstGesture) {
  const keys = new Set();
  let actions = ACTION_NONE;
  let dragDeltaAccum = 0;
  let wheelDeltaAccum = 0;

  let dragging = false;
  let pointerId = null;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastAngle = 0;
  let movedDistance = 0;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function isInsideMute(pt, layout) {
    const b = layout.muteButton;
    const dx = pt.x - b.x;
    const dy = pt.y - b.y;
    return dx * dx + dy * dy <= (b.r + 6) * (b.r + 6);
  }

  function isInsideRestart(pt, layout) {
    const b = layout.restartButton;
    return Math.abs(pt.x - b.x) <= b.w * 0.55 && Math.abs(pt.y - b.y) <= b.h * 0.65;
  }

  function findHitPiece(pt, layout, state) {
    const hitR = layout.pieceScale * 1.55;
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      if (piece.state !== 'drifting') continue;
      const pos = getPieceScreenPosition(piece, layout, state.dialAngle);
      const dx = pt.x - pos.x;
      const dy = pt.y - pos.y;
      if (dx * dx + dy * dy <= hitR * hitR) return i;
    }
    return -1;
  }

  function updateCursor(pt) {
    const layout = getLayout();
    const state = getState();
    if (dragging) {
      canvas.classList.add('dragging');
      canvas.classList.remove('pointer');
      return;
    }
    canvas.classList.remove('dragging');
    const clickable =
      isInsideMute(pt, layout) ||
      state.phase === PHASE_TITLE ||
      (state.phase === PHASE_GOODNIGHT && isInsideRestart(pt, layout)) ||
      (state.phase === PHASE_PLAY && findHitPiece(pt, layout, state) !== -1);
    canvas.classList.toggle('pointer', clickable);
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    if (onFirstGesture) onFirstGesture();

    const pt = canvasPoint(event);
    const layout = getLayout();
    const state = getState();

    if (isInsideMute(pt, layout)) {
      actions |= ACTION_MUTE;
      return;
    }

    if (state.phase === PHASE_TITLE) {
      actions |= ACTION_START;
      return;
    }

    if (state.phase === PHASE_GOODNIGHT) {
      if (isInsideRestart(pt, layout)) {
        actions |= ACTION_RESTART;
      }
      return;
    }

    if (state.phase !== PHASE_PLAY) return;

    dragging = true;
    pointerId = event.pointerId;
    downX = pt.x;
    downY = pt.y;
    lastX = pt.x;
    lastAngle = Math.atan2(pt.y - layout.cy, pt.x - layout.cx);
    movedDistance = 0;
    canvas.classList.add('dragging');
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(pointerId);
      } catch {
        // Ignore synthetic pointer events without active capture.
      }
    }
  }

  function onPointerMove(event) {
    const pt = canvasPoint(event);
    if (!dragging || (pointerId !== null && event.pointerId !== pointerId)) {
      updateCursor(pt);
      return;
    }

    const layout = getLayout();
    const dx = pt.x - layout.cx;
    const dy = pt.y - layout.cy;
    const dist = Math.hypot(dx, dy);
    movedDistance += Math.hypot(pt.x - lastX, pt.y - downY) * 0.25 + Math.abs(pt.x - lastX) * 0.75;

    if (dist > layout.moonRadius * 0.35) {
      const currentAngle = Math.atan2(dy, dx);
      const delta = angleDelta(lastAngle, currentAngle);
      dragDeltaAccum += delta;
      lastAngle = currentAngle;
    } else {
      // Near dead center, fall back gracefully to slow horizontal dragging.
      dragDeltaAccum += ((pt.x - lastX) / Math.max(120, layout.ringRadius)) * 0.8;
    }
    lastX = pt.x;
  }

  function onPointerUp(event) {
    if (!dragging || (pointerId !== null && event.pointerId !== pointerId)) return;
    const pt = canvasPoint(event);
    const layout = getLayout();
    const state = getState();

    const totalMove = Math.hypot(pt.x - downX, pt.y - downY);
    if (totalMove < 10 && movedDistance < 18 && state.phase === PHASE_PLAY) {
      const hitIndex = findHitPiece(pt, layout, state);
      if (hitIndex !== -1 && onNudgePiece) {
        onNudgePiece(hitIndex);
      }
    }

    dragging = false;
    pointerId = null;
    canvas.classList.remove('dragging');
    updateCursor(pt);
  }

  function onWheel(event) {
    const state = getState();
    if (state.phase !== PHASE_PLAY) return;
    event.preventDefault();
    if (onFirstGesture) onFirstGesture();
    const dir = Math.sign(event.deltaY || event.deltaX || 0);
    wheelDeltaAccum += dir * DIAL.wheelStep;
  }

  function onKeyDown(event) {
    if (onFirstGesture) onFirstGesture();
    const code = event.code;

    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD' || code === 'Space') {
      event.preventDefault();
    }

    if (code === 'Space' || code === 'Enter') {
      const state = getState();
      if (state.phase === PHASE_TITLE) actions |= ACTION_START;
      else if (state.phase === PHASE_GOODNIGHT) actions |= ACTION_RESTART;
      return;
    }

    if (code === 'KeyM' && !event.repeat) {
      actions |= ACTION_MUTE;
      return;
    }

    if (code === 'KeyR' && !event.repeat) {
      actions |= ACTION_RESTART;
      return;
    }

    keys.add(code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onBlur() {
    keys.clear();
    dragging = false;
    pointerId = null;
    canvas.classList.remove('dragging');
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function sampleControl() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const keyAxis = (right ? 1 : 0) - (left ? 1 : 0);
    const dragDelta = dragDeltaAccum;
    const wheelDelta = wheelDeltaAccum;
    dragDeltaAccum = 0;
    wheelDeltaAccum = 0;
    return { keyAxis, dragDelta, wheelDelta };
  }

  function takeActions() {
    const out = actions;
    actions = ACTION_NONE;
    return out;
  }

  return {
    sampleControl,
    takeActions,
  };
}
