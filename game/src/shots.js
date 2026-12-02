// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot, so the frame
// is what a short game really looks like and the same seed always gives the same frame.
// The play pilot chases the lowest pollen, keeps clear of wasps and fires when one lines up
// above the moth; the end pilot is reckless — it chases pollen and ignores wasps — so it is
// stung once the garden speeds up, as a hurried player is.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** A fake input the autopilot drives: moveVector reads this object, not the real input. */
function fakeInput() {
  return {
    moveX: 0,
    moveY: 0,
    dashQueued: false,
    shootQueued: false,
    shootHeld: false,
    moveVector() {
      return { x: this.moveX, y: this.moveY };
    },
  };
}

/** The nearest wasp inside `radius` of the moth, or null. */
function nearWasp(state, radius) {
  let found = null;
  let foundD = radius;
  for (const w of state.wasps) {
    const d = Math.hypot(w.x - state.player.x, w.y - state.player.y);
    if (d < foundD) {
      found = w;
      foundD = d;
    }
  }
  return found;
}

function autopilot(state, reckless) {
  const input = fakeInput();
  const p = state.player;
  // Steer toward the lowest pollen.
  let target = null;
  for (const o of state.pollen) {
    if (target === null || o.y > target.y) target = o;
  }
  let tx = target === null ? FIELD.width / 2 : target.x;
  let ty = target === null ? p.y : target.y;
  if (!reckless) {
    const threat = nearWasp(state, 120);
    if (threat !== null) {
      // Flee sideways from the wasp, and dash if it is right on top of us.
      tx = p.x + (p.x < threat.x ? -160 : 160);
      ty = p.y + 60;
      if (Math.hypot(threat.x - p.x, threat.y - p.y) < 70) input.dashQueued = true;
    }
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy) || 1;
  input.moveX = dx / dist;
  input.moveY = dy / dist;
  if (dist < 12) {
    input.moveX = 0;
    input.moveY = 0;
  }
  // Fire when a wasp is roughly above the moth.
  for (const w of state.wasps) {
    if (w.y < p.y && Math.abs(w.x - p.x) < 26) {
      input.shootHeld = true;
      break;
    }
  }
  return input;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    const input = fakeInput();
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, input, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const reckless = name === 'end';
  const limit = reckless ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, reckless), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
