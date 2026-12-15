/**
 * Modul SFX sintetis berbasis Web Audio API (tanpa file audio eksternal).
 */

let audioCtx = null;
let muted = false;
let lastHoverTime = 0;

if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
}

function getAudioContext({ requireRunning = false } = {}) {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    if (requireRunning) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    if (requireRunning) return null;
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function toggleSoundMuted() {
  muted = !muted;
  return muted;
}

function createNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Suara tick halus cyber-occult saat mengarahkan kursor ke tombol / menu.
 */
export function playMenuHover() {
  if (muted) return;
  const nowMs = Date.now();
  if (nowMs - lastHoverTime < 45) return;
  const ctx = getAudioContext({ requireRunning: true });
  if (!ctx) return;
  lastHoverTime = nowMs;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.028);

  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

/**
 * Suara gesek kertas/energi ringan saat mengarahkan kursor ke kartu.
 */
export function playCardHover() {
  if (muted) return;
  const nowMs = Date.now();
  if (nowMs - lastHoverTime < 45) return;
  const ctx = getAudioContext({ requireRunning: true });
  if (!ctx) return;
  lastHoverTime = nowMs;

  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.035);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(3200, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.055, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.038);

  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.025);
  oGain.gain.setValueAtTime(0.03, now);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);
}

/**
 * Suara klik/gesek kartu yang tajam saat memilih kartu.
 */
export function playCardSelect() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // High-pass short noise swish
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.055);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(2400, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.14, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.055);

  // Short crisp pluck
  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(1380, now + 0.04);
  oGain.gain.setValueAtTime(0.08, now);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

/**
 * Suara gesek/ketukan tajam saat kartu dijatuhkan ke target.
 */
export function playCardDrop() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.07);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(1.5, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.18, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.07);

  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(120, now + 0.065);
  oGain.gain.setValueAtTime(0.16, now);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

/**
 * Nada naik cerah (chime) untuk kartu Buff.
 */
export function playBuff() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  });
}

/**
 * Nada turun rendah (ominous) untuk kartu Debuff.
 */
export function playDebuff() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(88, now + 0.32);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(950, now);
  filter.frequency.exponentialRampToValueAtTime(220, now + 0.32);

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.35);
}

/**
 * Efek suara glitch / frekuensi acak dramatis untuk kartu Chaos.
 */
export function playChaos() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const steps = 7;

  for (let i = 0; i < steps; i += 1) {
    const start = now + i * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i % 2 === 0 ? 'square' : 'sawtooth';

    const randomFreq = 180 + Math.random() * 1400;
    osc.frequency.setValueAtTime(randomFreq, start);
    osc.frequency.setValueAtTime(140 + Math.random() * 900, start + 0.022);

    gain.gain.setValueAtTime(0.11, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.044);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.045);
  }

  // Sub-bass glitch drop at the end
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(190, now + 0.12);
  sub.frequency.exponentialRampToValueAtTime(42, now + 0.44);
  subGain.gain.setValueAtTime(0.24, now + 0.12);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now + 0.12);
  sub.stop(now + 0.46);
}

/**
 * Dentuman bass singkat saat fase Clash saling serang.
 */
export function playHit() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Low sine punch
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(36, now + 0.18);

  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);

  // Brief impact transient
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.06);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.18, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.065);
}

/**
 * Suara charge-up diikuti ledakan bass dramatis saat Ultimate aktif.
 */
export function playUltimate() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const impactAt = now + 0.62;

  // Phase 1: Charge-up riser
  const riser = ctx.createOscillator();
  const riserFilter = ctx.createBiquadFilter();
  const riserGain = ctx.createGain();

  riser.type = 'sawtooth';
  riser.frequency.setValueAtTime(140, now);
  riser.frequency.exponentialRampToValueAtTime(880, impactAt);

  riserFilter.type = 'bandpass';
  riserFilter.frequency.setValueAtTime(320, now);
  riserFilter.frequency.exponentialRampToValueAtTime(2800, impactAt);
  riserFilter.Q.setValueAtTime(2.5, now);

  riserGain.gain.setValueAtTime(0.01, now);
  riserGain.gain.linearRampToValueAtTime(0.16, impactAt - 0.04);
  riserGain.gain.exponentialRampToValueAtTime(0.001, impactAt + 0.02);

  riser.connect(riserFilter);
  riserFilter.connect(riserGain);
  riserGain.connect(ctx.destination);
  riser.start(now);
  riser.stop(impactAt + 0.03);

  // Phase 2: Bass Explosion
  const boom = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(145, impactAt);
  boom.frequency.exponentialRampToValueAtTime(28, impactAt + 0.72);

  boomGain.gain.setValueAtTime(0.42, impactAt);
  boomGain.gain.exponentialRampToValueAtTime(0.001, impactAt + 0.75);

  boom.connect(boomGain);
  boomGain.connect(ctx.destination);
  boom.start(impactAt);
  boom.stop(impactAt + 0.76);

  // Phase 2: Filtered explosion noise tail
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.55);
  const nFilter = ctx.createBiquadFilter();
  nFilter.type = 'lowpass';
  nFilter.frequency.setValueAtTime(1400, impactAt);
  nFilter.frequency.exponentialRampToValueAtTime(180, impactAt + 0.55);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.26, impactAt);
  nGain.gain.exponentialRampToValueAtTime(0.001, impactAt + 0.55);

  noise.connect(nFilter);
  nFilter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(impactAt);
  noise.stop(impactAt + 0.56);
}
