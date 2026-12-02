// Tiny synthesized sound effects (WebAudio oscillators, no audio files).
// Sounds are created lazily on the first user gesture so browsers allow them.

let audio = null;
let muted = false;

function ensureAudio() {
  if (audio) return audio;
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    audio = new Ctx();
  } catch {
    return null;
  }
  return audio;
}

/** Play a short two-note blip: (start frequency, end frequency, seconds). */
function blip(from, to, seconds, type = 'sine', volume = 0.12) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is decoration; a failure never breaks the game.
  }
}

export const soundEffects = {
  plant() { blip(320, 180, 0.12, 'triangle', 0.1); },
  water() { blip(900, 420, 0.18, 'sine', 0.07); },
  harvest() { blip(520, 780, 0.14, 'triangle', 0.12); blip(780, 1040, 0.16, 'sine', 0.08); },
  coin() { blip(990, 1320, 0.1, 'square', 0.05); },
  buy() { blip(660, 660, 0.08, 'square', 0.06); },
  day() { blip(440, 660, 0.25, 'sine', 0.07); },
  error() { blip(220, 160, 0.15, 'sawtooth', 0.05); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
