// Tiny WebAudio sounds for Terraced Hillside Farm: no audio files, every
// blip is synthesised in the browser, so the game loads nothing at all.

let context = null;

function audioContext() {
  if (context) return context;
  const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioCtx) return null;
  context = new AudioCtx();
  return context;
}

function blip(freq, at, dur, type, gain) {
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + at + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.05);
}

export function playPlant() {
  blip(320, 0, 0.12, 'triangle', 0.12);
  blip(480, 0.07, 0.14, 'triangle', 0.1);
}

export function playWater() {
  blip(900, 0, 0.1, 'sine', 0.07);
  blip(700, 0.08, 0.1, 'sine', 0.06);
  blip(520, 0.16, 0.16, 'sine', 0.06);
}

export function playHarvest() {
  blip(523, 0, 0.1, 'triangle', 0.12);
  blip(659, 0.08, 0.1, 'triangle', 0.12);
  blip(784, 0.16, 0.18, 'triangle', 0.12);
}

export function playDay() {
  blip(392, 0, 0.15, 'sine', 0.1);
  blip(330, 0.14, 0.2, 'sine', 0.1);
}

export function playSell() {
  blip(880, 0, 0.09, 'square', 0.05);
  blip(1174, 0.08, 0.14, 'square', 0.05);
}

export function playError() {
  blip(180, 0, 0.15, 'sawtooth', 0.05);
}
