// Keyboard + mouse input for Lumen Moth.
// Arrow keys / WASD steer, mouse steers toward the pointer, Space or click fires a light
// pulse, Shift or right-click dashes, P pauses, M mutes, Enter / R confirms.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    mouseX: null,
    mouseY: null,
    mouseActive: false,
    shootHeld: false,
    dashQueued: false,
    shootQueued: false,
  };
  const pressed = new Set();
  let lastMouseMove = -1e9;

  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const key = keyOf(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) event.preventDefault();
    if (!event.repeat) {
      if (key === ' ') state.shootQueued = true;
      if (key === 'Shift') state.dashQueued = true;
      if (key === 'Enter' || key === 'r' || key === 'R') pressed.add(ACTION_RESTART);
      if (key === 'Enter' || key === ' ') pressed.add(ACTION_CONFIRM);
      if (key === 'p' || key === 'P' || key === 'Escape') pressed.add(ACTION_PAUSE);
      if (key === 'm' || key === 'M') pressed.add(ACTION_MUTE);
    }
    keys.add(key);
  }

  function onKeyUp(event) {
    keys.delete(keyOf(event));
  }

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 960 / rect.width;
    const scaleY = 540 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function onPointerMove(event) {
    const p = pointerPos(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    lastMouseMove = performance.now();
  }

  function onPointerDown(event) {
    const p = pointerPos(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    lastMouseMove = performance.now();
    if (event.button === 2) {
      state.dashQueued = true;
    } else {
      state.shootHeld = true;
      state.shootQueued = true;
    }
    pressed.add(ACTION_CONFIRM);
  }

  function onPointerUp(event) {
    if (event.button !== 2) state.shootHeld = false;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    keys.clear();
    state.shootHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    state,
    /** Edge-triggered actions pressed since the last read; clears them. */
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    /** The steering vector for this frame: keys win while held, else the mouse. */
    moveVector(player, now) {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
      if (x !== 0 || y !== 0) {
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len };
      }
      if (state.mouseActive && state.mouseX !== null && now - lastMouseMove < 4000) {
        const dx = state.mouseX - player.x;
        const dy = state.mouseY - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) return { x: dx / dist, y: dy / dist, near: dist < 90 };
      }
      return { x: 0, y: 0 };
    },
  };
}
