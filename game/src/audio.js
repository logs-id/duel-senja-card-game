// Synthesized WebAudio sound effects — no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = gain;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  draw()   { tone(660, 0.09, 'triangle', 0.06, 880); },
  play()   { tone(392, 0.12, 'triangle', 0.1); tone(587, 0.14, 'triangle', 0.1, null, 0.07); },
  attack() { noise(0.16, 0.14); tone(160, 0.18, 'sawtooth', 0.07, 70); },
  hurt()   { tone(220, 0.16, 'square', 0.06, 110); },
  die()    { tone(440, 0.35, 'sawtooth', 0.08, 55); noise(0.25, 0.08); },
  spell()  { tone(880, 0.2, 'sine', 0.1, 1560); tone(1320, 0.22, 'sine', 0.07, 1980, 0.08); },
  heal()   { tone(523, 0.18, 'sine', 0.09); tone(659, 0.18, 'sine', 0.09, null, 0.1); tone(784, 0.24, 'sine', 0.09, null, 0.2); },
  shield() { tone(330, 0.2, 'triangle', 0.1, 495); },
  turn()   { tone(494, 0.1, 'triangle', 0.07); },
  error()  { tone(196, 0.14, 'square', 0.06); },
  win()    { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.13)); },
  lose()   { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.18)); },
};
