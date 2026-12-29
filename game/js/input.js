// Pointer and keyboard input handler with window-level pointer tracking.

function toCanvasCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

function hitRect(pt, rect) {
  return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

function setupInput(canvas, callbacks) {
  let pointerDown = false;
  let lastPointerX = 0;
  let lastWiggleSign = 0;
  let wiggleDecay = 0;

  function updateAimFromPoint(pt) {
    if (pt.y < RINK_TOP || pt.y > RINK_BOTTOM) return;
    const dx = Math.max(80, pt.x - HACK_X);
    const dy = pt.y - HACK_Y;
    const rawAngle = Math.atan2(dy, dx);
    const clampedAngle = Math.max(-0.42, Math.min(0.42, rawAngle));
    const power = Math.max(5, Math.min(100, stopXToPower(pt.x)));
    if (callbacks.onAim) callbacks.onAim(clampedAngle, power);
  }

  canvas.addEventListener('pointerdown', (e) => {
    const pt = toCanvasCoords(canvas, e.clientX, e.clientY);
    pointerDown = true;
    lastPointerX = pt.x;
    if (callbacks.onPointerDown) callbacks.onPointerDown(pt);
  });

  window.addEventListener('pointermove', (e) => {
    const pt = toCanvasCoords(canvas, e.clientX, e.clientY);
    const dx = pt.x - lastPointerX;
    lastPointerX = pt.x;

    if (Math.abs(dx) > 10) {
      const sign = dx > 0 ? 1 : -1;
      if (lastWiggleSign !== 0 && sign !== lastWiggleSign) {
        wiggleDecay = 0.25;
        if (callbacks.onWiggleSweep) callbacks.onWiggleSweep();
      }
      lastWiggleSign = sign;
    }

    if (callbacks.onPointerMove) callbacks.onPointerMove(pt, pointerDown);
    if (!pointerDown) {
      updateAimFromPoint(pt);
    }
  });

  window.addEventListener('pointerup', (e) => {
    const pt = toCanvasCoords(canvas, e.clientX, e.clientY);
    pointerDown = false;
    if (callbacks.onPointerUp) callbacks.onPointerUp(pt);
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 3 : -3;
    if (callbacks.onPowerDelta) callbacks.onPowerDelta(delta);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'q') callbacks.onSpin && callbacks.onSpin(1);
    else if (k === 'e') callbacks.onSpin && callbacks.onSpin(-1);
    else if (k === 'w') callbacks.onPowerDelta && callbacks.onPowerDelta(2.5);
    else if (k === 's') callbacks.onPowerDelta && callbacks.onPowerDelta(-2.5);
    else if (e.key === 'ArrowLeft') callbacks.onAngleDelta && callbacks.onAngleDelta(-0.015);
    else if (e.key === 'ArrowRight') callbacks.onAngleDelta && callbacks.onAngleDelta(0.015);
    else if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      callbacks.onSweepKey && callbacks.onSweepKey(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      callbacks.onThrow && callbacks.onThrow();
    } else if (k === 'r') {
      callbacks.onRestart && callbacks.onRestart();
    } else if (k === 'm') {
      callbacks.onToggleMute && callbacks.onToggleMute();
    } else if (k === 'f') {
      callbacks.onFastForward && callbacks.onFastForward();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.code === 'Space') {
      callbacks.onSweepKey && callbacks.onSweepKey(false);
    }
  });

  return {
    isPointerDown: () => pointerDown,
    hasWiggleSweep: (dt) => {
      if (wiggleDecay > 0) {
        wiggleDecay = Math.max(0, wiggleDecay - dt);
        return true;
      }
      return false;
    },
  };
}
