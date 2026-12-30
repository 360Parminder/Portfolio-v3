"use client";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Pink-ish noise feels much warmer and more like thick chart paper than harsh white noise
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const grain = b0 + b1 + b2 + white * 0.14;
    // Subtle random micro-crinkles for heavy cotton paper texture
    const crinkle = Math.random() < 0.0025 ? (Math.random() * 2 - 1) * 0.65 : 0;
    data[i] = Math.max(-1, Math.min(1, grain * 0.55 + crinkle));
  }
  return buffer;
}

/** Realistic chart-paper rolling / folding up foley (right -> left) */
export function playPaperFoldSound(durationSec = 1.4) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, durationSec);

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.setValueAtTime(520, now);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.Q.setValueAtTime(0.85, now);
  bandpass.frequency.setValueAtTime(1150, now);
  bandpass.frequency.exponentialRampToValueAtTime(2100, now + durationSec * 0.45);
  bandpass.frequency.exponentialRampToValueAtTime(980, now + durationSec);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.32, now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.24, now + durationSec * 0.42);
  gain.gain.exponentialRampToValueAtTime(0.36, now + durationSec * 0.72);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

  source.connect(highpass);
  highpass.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);

  source.start(now);
  source.stop(now + durationSec + 0.05);
}

/** Realistic chart-paper unrolling / flattening foley (left -> right) */
export function playPaperUnfoldSound(durationSec = 1.45) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, durationSec);

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.setValueAtTime(420, now);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.Q.setValueAtTime(0.75, now);
  bandpass.frequency.setValueAtTime(920, now);
  bandpass.frequency.exponentialRampToValueAtTime(1850, now + durationSec * 0.5);
  bandpass.frequency.exponentialRampToValueAtTime(760, now + durationSec);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.28, now + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.34, now + durationSec * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.18, now + durationSec * 0.86);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

  source.connect(highpass);
  highpass.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);

  source.start(now);
  source.stop(now + durationSec + 0.05);
}
