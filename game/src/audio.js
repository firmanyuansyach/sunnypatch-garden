// Sunnypatch Garden — tiny synthesized sounds (WebAudio, no files):
// a soft plip for planting, a splash for watering, a chime for harvest,
// a low thud for the shovel and a little arpeggio when the day ends.
let audio = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureAudio() {
  if (audio) return audio;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  } catch {
    return null;
  }
  return audio;
}

function blip(freq, dur, type, gain, when = 0) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + dur + 0.02);
}

export const sounds = {
  plant() { blip(320, 0.12, 'sine', 0.15); blip(480, 0.1, 'sine', 0.1, 0.06); },
  water() { blip(900, 0.08, 'sine', 0.08); blip(700, 0.1, 'sine', 0.07, 0.07); blip(1100, 0.09, 'sine', 0.06, 0.14); },
  harvest() { blip(660, 0.12, 'triangle', 0.16); blip(880, 0.16, 'triangle', 0.16, 0.08); },
  shovel() { blip(140, 0.12, 'square', 0.1); },
  coin() { blip(990, 0.1, 'sine', 0.12); blip(1320, 0.14, 'sine', 0.12, 0.07); },
  day() { blip(392, 0.14, 'triangle', 0.12); blip(523, 0.14, 'triangle', 0.12, 0.12); blip(659, 0.2, 'triangle', 0.12, 0.24); },
  error() { blip(160, 0.15, 'sawtooth', 0.06); },
};
