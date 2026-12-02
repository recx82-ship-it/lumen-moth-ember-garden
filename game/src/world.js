// Lumen Moth — Ember Garden: the world.
// You are a glow-moth in a night garden. Drift through the dark, gather the glowing pollen
// that falls from the moonflowers, and zap the thorn-wasps before they sting you. Pollen
// gathered in quick succession builds a combo multiplier; a golden moonpetal restores a life.
import { COMBO_MAX, COMBO_WINDOW, FIELD, LIVES, MAX_LIVES, PLAYER, POLLEN, SHOT, STEP, WASP } from './config.js';

export const EVENT_COLLECT = 1;
export const EVENT_SHOOT = 2;
export const EVENT_ZAP = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WAVE = 32;
export const EVENT_DASH = 64;
export const EVENT_MOONPETAL = 128;

const TAU = Math.PI * 2;

function waveQuota(wave) {
  return 10 + wave * 4;
}

export function createWorld(random) {
  const state = freshState();
  let pollenTimer = 0;
  let waspTimer = 1.6;
  let petalTimer = 14;

  function freshState() {
    return {
      time: 0,
      score: 0,
      lives: LIVES,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      collectedThisWave: 0,
      waveBanner: 0,
      shake: 0,
      flash: 0,
      player: {
        x: FIELD.width / 2,
        y: FIELD.height - 90,
        vx: 0,
        vy: 0,
        wing: 0,
        invuln: 0,
        dashTime: 0,
        dashCd: 0,
        shotCd: 0,
        trail: [],
      },
      pollen: [],
      wasps: [],
      shots: [],
      petals: [],
      particles: [],
      popups: [],
      fireflies: [],
      stars: [],
    };
  }

  function reset() {
    const next = freshState();
    for (const key of Object.keys(state)) state[key] = next[key];
    pollenTimer = 0.4;
    waspTimer = 1.6;
    petalTimer = 14;
    for (let i = 0; i < 70; i += 1) {
      state.stars.push({ x: random.range(0, FIELD.width), y: random.range(0, FIELD.height * 0.62), r: random.range(0.6, 1.9), tw: random.range(0, TAU) });
    }
    for (let i = 0; i < 14; i += 1) {
      state.fireflies.push({ x: random.range(0, FIELD.width), y: random.range(120, FIELD.height - 60), phase: random.range(0, TAU), speed: random.range(0.2, 0.6) });
    }
    for (let i = 0; i < 5; i += 1) spawnPollen(true);
  }

  function spawnPollen(anywhere = false) {
    state.pollen.push({
      x: random.range(30, FIELD.width - 30),
      y: anywhere ? random.range(40, FIELD.height * 0.6) : -14,
      vy: random.range(POLLEN.fallMin, POLLEN.fallMax),
      sway: random.range(0, TAU),
      swaySpeed: random.range(0.8, 1.8),
      phase: random.range(0, TAU),
      hue: random.pick([48, 52, 38, 58]),
      r: random.range(8, 12),
    });
  }

  function spawnWasp() {
    const hp = state.wave >= 4 ? 2 : 1;
    const fromTop = random.next() < 0.75;
    state.wasps.push({
      x: fromTop ? random.range(30, FIELD.width - 30) : random.pick([20, FIELD.width - 20]),
      y: fromTop ? -20 : random.range(60, 220),
      vx: 0,
      vy: random.range(WASP.fallMin, WASP.fallMax) + state.wave * 7,
      sway: random.range(0, TAU),
      swaySpeed: random.range(1.4, 2.6),
      wing: random.range(0, TAU),
      hp,
      maxHp: hp,
      r: WASP.radius,
    });
  }

  function spawnPetal() {
    state.petals.push({
      x: random.next() < 0.5 ? -24 : FIELD.width + 24,
      y: random.range(90, 260),
      vx: (random.next() < 0.5 ? 1 : -1) * random.range(34, 52),
      phase: random.range(0, TAU),
      r: 15,
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, TAU);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 20,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        r: random.range(1.5, 3.5),
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1.0 });
  }

  function comboMult() {
    return 1 + Math.min(state.combo, COMBO_MAX);
  }

  function step(dt, input, autoFire) {
    let events = 0;
    const p = state.player;
    state.time += dt;
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.5);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.shotCd > 0) p.shotCd -= dt;
    if (p.dashTime > 0) p.dashTime -= dt;

    // --- steering ---
    const mv = input.moveVector(p, performance.now());
    const speed = p.dashTime > 0 ? PLAYER.dashSpeed : PLAYER.speed;
    const ease = mv.near ? 0.55 : 1;
    p.vx = mv.x * speed * ease;
    p.vy = mv.y * speed * ease;
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - PLAYER.radius - 8, Math.max(64, p.y + p.vy * dt));
    p.wing += dt * (p.dashTime > 0 ? 42 : 26);
    p.trail.push({ x: p.x, y: p.y, life: 0.35 });
    if (p.trail.length > 14) p.trail.shift();
    for (const t of p.trail) t.life -= dt;

    if (input.dashQueued && p.dashCd <= 0 && p.dashTime <= 0) {
      p.dashTime = PLAYER.dashTime;
      p.dashCd = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.08);
      events |= EVENT_DASH;
    }
    input.dashQueued = false;

    const wantShot = input.shootQueued || input.shootHeld || autoFire;
    if (wantShot && p.shotCd <= 0) {
      p.shotCd = PLAYER.shotCooldown;
      state.shots.push({ x: p.x, y: p.y - 18, vy: -SHOT.speed, life: SHOT.life });
      events |= EVENT_SHOOT;
    }
    input.shootQueued = false;

    // --- spawning ---
    pollenTimer -= dt;
    if (pollenTimer <= 0) {
      spawnPollen();
      pollenTimer = Math.max(0.32, 0.95 - state.wave * 0.05);
    }
    waspTimer -= dt;
    if (waspTimer <= 0) {
      spawnWasp();
      waspTimer = Math.max(0.55, 2.3 - state.wave * 0.16) * random.range(0.8, 1.25);
    }
    petalTimer -= dt;
    if (petalTimer <= 0) {
      spawnPetal();
      petalTimer = random.range(16, 24);
    }

    // --- pollen ---
    for (const o of state.pollen) {
      o.y += o.vy * dt;
      o.sway += o.swaySpeed * dt;
      o.x += Math.sin(o.sway) * POLLEN.sway * dt;
      o.phase += dt * 3;
    }
    state.pollen = state.pollen.filter((o) => o.y < FIELD.height + 20);

    // --- wasps ---
    for (const w of state.wasps) {
      w.sway += w.swaySpeed * dt;
      w.wing += dt * 30;
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const dist = Math.hypot(dx, dy) || 1;
      const chase = state.wave >= 2 ? Math.min(26 + state.wave * 3, 60) : 0;
      w.vx = Math.sin(w.sway) * 46 + (dx / dist) * chase;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.x = Math.min(FIELD.width - 10, Math.max(10, w.x));
    }
    state.wasps = state.wasps.filter((w) => w.y < FIELD.height + 30);

    // --- shots ---
    for (const s of state.shots) {
      s.y += s.vy * dt;
      s.life -= dt;
    }
    state.shots = state.shots.filter((s) => s.life > 0 && s.y > -20);

    // --- petals ---
    for (const pt of state.petals) {
      pt.x += pt.vx * dt;
      pt.phase += dt * 2;
    }
    state.petals = state.petals.filter((pt) => pt.x > -40 && pt.x < FIELD.width + 40);

    // --- shot vs wasp ---
    for (const s of state.shots) {
      for (const w of state.wasps) {
        if (Math.hypot(s.x - w.x, s.y - w.y) < w.r + SHOT.radius + 4) {
          s.life = 0;
          w.hp -= 1;
          burst(s.x, s.y, '#bfe9ff', 8, 160);
          if (w.hp <= 0) {
            w.y = FIELD.height + 999;
            const gained = WASP.score * comboMult();
            state.score += gained;
            popup(w.x, w.y - 10, `+${gained}`, '#bfe9ff');
            burst(w.x, w.y, '#ffb347', 16, 220);
            events |= EVENT_ZAP;
          }
          break;
        }
      }
    }
    state.wasps = state.wasps.filter((w) => w.y < FIELD.height + 100);

    // --- pollen vs player ---
    for (const o of state.pollen) {
      if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + PLAYER.radius) {
        o.y = FIELD.height + 999;
        state.combo = Math.min(state.combo + 1, COMBO_MAX * 2);
        state.comboTimer = COMBO_WINDOW;
        const gained = POLLEN.score * comboMult();
        state.score += gained;
        state.collectedThisWave += 1;
        popup(o.x, o.y - 12, `+${gained}`, '#ffe27a');
        burst(o.x, o.y, '#ffe27a', 10, 170);
        events |= EVENT_COLLECT;
        if (state.collectedThisWave >= waveQuota(state.wave)) {
          state.wave += 1;
          state.collectedThisWave = 0;
          state.waveBanner = 2.2;
          const bonus = 50 * state.wave;
          state.score += bonus;
          popup(p.x, p.y - 40, `WAVE ${state.wave}  +${bonus}`, '#8dffb0');
          events |= EVENT_WAVE;
        }
      }
    }
    state.pollen = state.pollen.filter((o) => o.y < FIELD.height + 100);

    // --- petal vs player ---
    for (const pt of state.petals) {
      if (Math.hypot(pt.x - p.x, pt.y - p.y) < pt.r + PLAYER.radius) {
        pt.x = FIELD.width + 999;
        state.score += 100;
        state.lives = Math.min(MAX_LIVES, state.lives + 1);
        popup(pt.x, pt.y - 14, '+100  +1 LIFE', '#ffd6f2');
        burst(pt.x, pt.y, '#ffd6f2', 22, 240);
        events |= EVENT_MOONPETAL;
      }
    }
    state.petals = state.petals.filter((pt) => pt.x < FIELD.width + 100);

    // --- wasp vs player ---
    if (p.invuln <= 0) {
      for (const w of state.wasps) {
        if (Math.hypot(w.x - p.x, w.y - p.y) < w.r + PLAYER.radius - 4) {
          w.y = FIELD.height + 999;
          state.lives -= 1;
          state.combo = 0;
          state.comboTimer = 0;
          p.invuln = PLAYER.invulnAfterHit;
          state.shake = 1;
          state.flash = 0.7;
          burst(p.x, p.y, '#ff6b6b', 20, 260);
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
          break;
        }
      }
    }
    state.wasps = state.wasps.filter((w) => w.y < FIELD.height + 100);

    // --- particles & popups ---
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pp of state.popups) {
      pp.y -= 34 * dt;
      pp.life -= dt * 0.8;
    }
    state.popups = state.popups.filter((pp) => pp.life > 0);
    for (const f of state.fireflies) {
      f.phase += dt * f.speed;
      f.x += Math.sin(f.phase * 1.7) * 12 * dt;
      f.y += Math.cos(f.phase * 1.3) * 9 * dt;
    }

    return events;
  }

  return { state, reset, step, waveQuota };
}

export { STEP };
