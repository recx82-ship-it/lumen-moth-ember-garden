// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COLLECT, EVENT_DASH, EVENT_HIT, EVENT_MOONPETAL, EVENT_OVER, EVENT_SHOOT, EVENT_WAVE, EVENT_ZAP } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sfx.unlock();
    announce(`Playing. 3 lives. Wave 1.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    sfx.over();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function playEvents(events) {
    if (events & EVENT_COLLECT) sfx.collect(world.state.combo);
    if (events & EVENT_SHOOT) sfx.shoot();
    if (events & EVENT_ZAP) sfx.zap();
    if (events & EVENT_DASH) sfx.dash();
    if (events & EVENT_WAVE) sfx.wave();
    if (events & EVENT_MOONPETAL) sfx.moonpetal();
    if (events & EVENT_HIT) {
      sfx.hit();
      announce(`Stung! ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const pressed = input.takePressed();
    if (pressed.has(ACTION_MUTE)) {
      const muted = sfx.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { moveVector: () => ({ x: 0, y: 0 }), dashQueued: false, shootQueued: false, shootHeld: false }, false);
      if (pressed.has(ACTION_CONFIRM) || pressed.has(ACTION_RESTART)) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (pressed.has(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        const delta = Math.min((now - last) / 1000, MAX_FRAME);
        accumulator += delta;
        while (accumulator >= STEP) {
          const events = world.step(STEP, input, false);
          playEvents(events);
          accumulator -= STEP;
          if (events & EVENT_OVER) {
            endGame();
            break;
          }
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (pressed.has(ACTION_PAUSE) || pressed.has(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (pressed.has(ACTION_RESTART) || pressed.has(ACTION_CONFIRM)) startGame();
    }
    last = now;
    renderer.draw(world.state, screen, best);
  }

  world.reset();
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
