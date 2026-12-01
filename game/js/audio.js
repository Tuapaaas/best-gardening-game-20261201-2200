// Sunpatch Hollow — tiny synthesised sounds. Every sound is a few WebAudio
// oscillators and a filter, made in code; no audio files, no network.

let audioContext = null;
let muted = false;

/** The shared AudioContext, created lazily on the first user gesture. */
export function ensureAudio() {
  if (audioContext) return audioContext;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    audioContext = Ctor ? new Ctor() : null;
  } catch {
    audioContext = null;
  }
  return audioContext;
}

/** Toggle sound on/off. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Whether sound is currently muted. */
export function isMuted() {
  return muted;
}

/** Play one short oscillator blip. */
function blip(freq, at, dur, type, gainValue) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  } catch {
    // Sound is garnish; a blocked context must never break the game.
  }
}

/** A soft patter for watering: three falling droplets. */
function waterSound() {
  blip(880, 0, 0.09, 'sine', 0.12);
  blip(660, 0.08, 0.09, 'sine', 0.1);
  blip(520, 0.16, 0.14, 'sine', 0.1);
}

/** Play the sound for a game event: plant, water, harvest, buy, sell, day, click, error. */
export function playGardenSound(event) {
  if (muted) return;
  ensureAudio();
  switch (event) {
    case 'plant':
      blip(220, 0, 0.12, 'triangle', 0.16);
      blip(330, 0.06, 0.12, 'triangle', 0.12);
      break;
    case 'water':
      waterSound();
      break;
    case 'harvest':
      blip(523, 0, 0.1, 'sine', 0.14);
      blip(659, 0.07, 0.1, 'sine', 0.14);
      blip(784, 0.14, 0.16, 'sine', 0.14);
      break;
    case 'buy':
      blip(988, 0, 0.1, 'square', 0.06);
      break;
    case 'sell':
      blip(784, 0, 0.09, 'sine', 0.14);
      blip(1047, 0.08, 0.18, 'sine', 0.14);
      break;
    case 'day':
      blip(392, 0, 0.14, 'triangle', 0.12);
      blip(523, 0.12, 0.2, 'triangle', 0.12);
      break;
    case 'error':
      blip(160, 0, 0.16, 'sawtooth', 0.07);
      break;
    case 'click':
    default:
      blip(440, 0, 0.06, 'sine', 0.08);
      break;
  }
}
