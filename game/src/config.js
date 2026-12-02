// Lumen Moth — Ember Garden: tuning constants for one game.
// The field is a fixed logical 960x540; the renderer scales it to the canvas.
export const FIELD = { width: 960, height: 540 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const MAX_LIVES = 5;
export const BEST_KEY = 'lumen-moth-best';
export const PLAYER = {
  radius: 16,
  speed: 360,
  dashSpeed: 940,
  dashTime: 0.16,
  dashCooldown: 1.1,
  shotCooldown: 0.22,
  invulnAfterHit: 2.0,
};
export const POLLEN = { radius: 11, score: 10, fallMin: 42, fallMax: 78, sway: 34 };
export const WASP = { radius: 17, score: 25, fallMin: 66, fallMax: 110 };
export const SHOT = { radius: 6, speed: 640, life: 0.85 };
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
