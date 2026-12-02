// Lumen Moth — Ember Garden: canvas renderer.
// One 960x540 logical field, scaled to the canvas. Draws the night garden (gradient sky,
// moon, stars, fireflies, grass), the moth, pollen, wasps, petals, particles, the HUD and
// the title / pause / game-over screens.
import { FIELD, MAX_LIVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function heart(ctx, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -11, 0, -5);
  ctx.bezierCurveTo(5, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawBackground(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, '#0b1030');
    sky.addColorStop(0.55, '#14264d');
    sky.addColorStop(1, '#1d3a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Moon with halo.
    const mx = FIELD.width - 118;
    const my = 74;
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
    halo.addColorStop(0, 'rgba(255, 244, 200, 0.55)');
    halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(mx, my, 34, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 190, 130, 0.5)';
    ctx.beginPath();
    ctx.arc(mx - 10, my - 6, 7, 0, TAU);
    ctx.arc(mx + 9, my + 10, 5, 0, TAU);
    ctx.arc(mx + 12, my - 12, 4, 0, TAU);
    ctx.fill();

    // Stars.
    for (const s of state.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 0.9 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Distant hills.
    ctx.fillStyle = '#0e1f33';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.quadraticCurveTo(180, 400, 360, 458);
    ctx.quadraticCurveTo(560, 505, 760, 448);
    ctx.quadraticCurveTo(880, 420, 960, 452);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.closePath();
    ctx.fill();

    // Grass at the bottom, swaying.
    ctx.strokeStyle = '#1e4d3a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let x = 8; x < FIELD.width; x += 22) {
      const sway = Math.sin(state.time * 1.2 + x * 0.05) * 6;
      const h = 16 + ((x * 37) % 23);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.height);
      ctx.quadraticCurveTo(x + sway, FIELD.height - h * 0.6, x + sway * 1.6, FIELD.height - h);
      ctx.stroke();
    }

    // Fireflies drifting through the garden.
    for (const f of state.fireflies) {
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(f.phase * 2));
      ctx.globalAlpha = glow * 0.8;
      ctx.fillStyle = '#c9f7a5';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPollen(o) {
    const pulse = 1 + Math.sin(o.phase) * 0.15;
    const glow = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, o.r * 3.2);
    glow.addColorStop(0, `hsla(${o.hue}, 100%, 72%, 0.85)`);
    glow.addColorStop(1, `hsla(${o.hue}, 100%, 60%, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 3.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `hsl(${o.hue}, 100%, 82%)`;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.32, 0, TAU);
    ctx.fill();
  }

  function drawWasp(w) {
    ctx.save();
    ctx.translate(w.x, w.y);
    // Wings, flapping.
    const flap = Math.sin(w.wing) * 0.5;
    ctx.fillStyle = 'rgba(200, 230, 255, 0.55)';
    ctx.save();
    ctx.rotate(-0.5 - flap * 0.4);
    ctx.beginPath();
    ctx.ellipse(-8, -12, 12, 5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.5 + flap * 0.4);
    ctx.beginPath();
    ctx.ellipse(8, -12, 12, 5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Striped body.
    ctx.fillStyle = '#2b1d08';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(-4, -10, 7, 20);
    ctx.fillRect(5, -9, 5, 18);
    // Stinger + eyes.
    ctx.fillStyle = '#1a1206';
    ctx.beginPath();
    ctx.moveTo(-13, -3);
    ctx.lineTo(-21, 0);
    ctx.lineTo(-13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(8, -4, 2.6, 0, TAU);
    ctx.arc(8, 4, 2.6, 0, TAU);
    ctx.fill();
    if (w.maxHp > 1) {
      ctx.fillStyle = w.hp >= 2 ? '#8dffb0' : '#ffb347';
      ctx.fillRect(-12, -20, 24 * (w.hp / w.maxHp), 3);
    }
    ctx.restore();
  }

  function drawPetal(pt) {
    const bob = Math.sin(pt.phase) * 4;
    ctx.save();
    ctx.translate(pt.x, pt.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255, 214, 242, 0.7)');
    glow.addColorStop(1, 'rgba(255, 214, 242, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd6f2';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU + pt.phase * 0.4;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 8, 5, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, time) {
    // Dash trail.
    for (const t of p.trail) {
      if (t.life <= 0) continue;
      ctx.globalAlpha = (t.life / 0.35) * 0.35;
      ctx.fillStyle = '#9be8ff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 12, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(p.x, p.y);
    // Glow.
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    glow.addColorStop(0, 'rgba(155, 232, 255, 0.5)');
    glow.addColorStop(1, 'rgba(155, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();
    // Wings, flapping fast.
    const flap = Math.sin(p.wing) * 0.55;
    ctx.fillStyle = '#bfe9ff';
    ctx.save();
    ctx.rotate(-0.35 - flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(-13, -6, 16, 9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.35 + flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(13, -6, 16, 9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Body.
    ctx.fillStyle = '#3a2b1c';
    ctx.beginPath();
    ctx.ellipse(0, 2, 7, 13, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.ellipse(0, 2, 7, 4, 0, 0, TAU);
    ctx.fill();
    // Head + antennae.
    ctx.fillStyle = '#3a2b1c';
    ctx.beginPath();
    ctx.arc(0, -12, 6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a2b1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -16);
    ctx.quadraticCurveTo(-8, -24, -12, -26);
    ctx.moveTo(3, -16);
    ctx.quadraticCurveTo(8, -24, 12, -26);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-2.4, -13, 1.8, 0, TAU);
    ctx.arc(2.4, -13, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // Dash cooldown ring under the moth.
    if (p.dashCd > 0) {
      const frac = 1 - p.dashCd / 1.1;
      ctx.strokeStyle = 'rgba(155, 232, 255, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 26, 8, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
      ctx.stroke();
    }
  }

  function drawHud(state, screen) {
    // Top bar.
    ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.fillStyle = 'rgba(155, 232, 255, 0.25)';
    ctx.fillRect(0, 52, FIELD.width, 1);

    // Lives, top-left.
    for (let i = 0; i < MAX_LIVES; i += 1) {
      heart(ctx, 28 + i * 26, 26, 17, i < state.lives ? '#ff6b81' : 'rgba(255,255,255,0.18)');
    }
    ctx.fillStyle = 'rgba(223, 232, 255, 0.85)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 28, 44);

    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(223, 232, 255, 0.75)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('SCORE', FIELD.width / 2, 14);
    ctx.fillStyle = '#fff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 34);

    // Combo meter under the score.
    if (state.combo > 0 && state.comboTimer > 0) {
      const mult = 1 + Math.min(state.combo, 8);
      const w = 110 * (state.comboTimer / 2.5);
      ctx.fillStyle = 'rgba(255, 226, 122, 0.25)';
      roundRect(ctx, FIELD.width / 2 - 55, 48, 110, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      roundRect(ctx, FIELD.width / 2 - 55, 48, Math.max(4, w), 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(`COMBO x${mult}`, FIELD.width / 2, 66);
    }

    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(223, 232, 255, 0.75)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('WAVE', FIELD.width - 24, 14);
    ctx.fillStyle = '#8dffb0';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(String(state.wave), FIELD.width - 24, 34);

    // Controls hint, bottom-right (not on the title screen).
    if (screen === SCREEN_PLAY) {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(223, 232, 255, 0.5)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('Move: mouse / arrows   •   Fire: click / Space   •   Dash: Shift / right-click   •   P pause   •   M mute', FIELD.width - 12, FIELD.height - 10);
    }
  }

  function drawBanner(text, sub, state) {
    const a = Math.min(1, state.waveBanner / 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8dffb0';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(141, 255, 176, 0.8)';
    ctx.shadowBlur = 24;
    ctx.fillText(text, FIELD.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(sub, FIELD.width / 2, 220);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(6, 10, 28, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 226, 122, 0.7)';
    ctx.shadowBlur = 30;
    ctx.fillText('LUMEN MOTH', FIELD.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#bfe9ff';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('— Ember Garden —', FIELD.width / 2, 202);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Gather the falling pollen. Zap the thorn-wasps. Chain combos.', FIELD.width / 2, 248);
    ctx.fillText('A golden moonpetal restores a life. Survive the waves.', FIELD.width / 2, 272);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to play', FIELD.width / 2, 330);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(223, 232, 255, 0.75)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Move: mouse or arrow keys  •  Fire: click or Space  •  Dash: Shift or right-click', FIELD.width / 2, 372);
    if (best > 0) {
      ctx.fillStyle = '#ffe27a';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 404);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(6, 8, 22, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b81';
    ctx.font = '800 56px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 107, 129, 0.7)';
    ctx.shadowBlur = 26;
    ctx.fillText('GAME OVER', FIELD.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(223, 232, 255, 0.85)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 212);
    ctx.fillStyle = '#fff';
    ctx.font = '800 52px system-ui, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 268);
    ctx.fillStyle = '#8dffb0';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`Reached wave ${state.wave}`, FIELD.width / 2, 306);
    ctx.fillStyle = '#ffe27a';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 336);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('Press R or click to fly again', FIELD.width / 2, 388);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(6, 8, 22, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 250);
    ctx.fillStyle = 'rgba(223, 232, 255, 0.85)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to keep flying', FIELD.width / 2, 288);
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground(state);
    for (const o of state.pollen) drawPollen(o);
    for (const pt of state.petals) drawPetal(pt);
    for (const w of state.wasps) drawWasp(w);
    for (const s of state.shots) {
      ctx.fillStyle = '#dff6ff';
      ctx.shadowColor = '#7dd7ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawPlayer(state.player, state.time);
    for (const pp of state.popups) {
      ctx.globalAlpha = Math.max(0, pp.life);
      ctx.fillStyle = pp.color;
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
    if (state.waveBanner > 0 && screen === SCREEN_PLAY) {
      drawBanner(`WAVE ${state.wave}`, 'The garden grows hungrier…', state);
    }
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 80, 80, ${state.flash * 0.22})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.restore();
  }

  return { draw, fit };
}
