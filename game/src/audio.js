// Synthesised sound effects: plain WebAudio oscillators, no audio files, no network.
// The context is created lazily on the first user gesture (browsers block audio before
// one), so screenshot staging and the title screen stay silent.
let ctx = null;
let muted = false;

function ensure() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      ctx = AC ? new AC() : null;
    } catch {
      ctx = null;
    }
  }
  if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (muted) return;
  const audio = ensure();
  if (audio === null) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  unlock() {
    ensure();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  get muted() {
    return muted;
  },
  collect(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    tone(base, base * 1.6, 0.12, 'sine', 0.16);
    tone(base * 2, base * 2.4, 0.09, 'triangle', 0.05);
  },
  shoot() {
    tone(880, 320, 0.1, 'square', 0.05);
  },
  zap() {
    tone(1400, 180, 0.14, 'sawtooth', 0.07);
    tone(220, 90, 0.18, 'triangle', 0.1);
  },
  hit() {
    tone(220, 55, 0.35, 'sawtooth', 0.16);
    tone(110, 40, 0.3, 'square', 0.08);
  },
  dash() {
    tone(300, 900, 0.12, 'sine', 0.08);
  },
  wave() {
    tone(392, 392, 0.12, 'triangle', 0.12);
    tone(523, 523, 0.12, 'triangle', 0.12, 0.12);
    tone(659, 659, 0.2, 'triangle', 0.12, 0.24);
  },
  moonpetal() {
    tone(523, 1046, 0.25, 'sine', 0.14);
    tone(784, 1568, 0.3, 'sine', 0.08, 0.08);
  },
  over() {
    tone(392, 392, 0.25, 'triangle', 0.12);
    tone(330, 330, 0.25, 'triangle', 0.12, 0.25);
    tone(262, 196, 0.55, 'triangle', 0.12, 0.5);
  },
};
