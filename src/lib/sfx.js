/**
 * Procedural Tactical Web Audio Engine (src/lib/sfx.js).
 * Menggunakan filtered noise buffers, sub-bass pitch envelopes, lowpass/bandpass
 * filters, dan harmonic sine/triangle chords tanpa gelombang square/sawtooth mentah.
 */

const SFX_MUTE_STORAGE_KEY = 'astral_division_sfx_muted';

let audioCtx = null;
let masterBus = null;
let noiseCache = null;
let lastHoverTime = 0;

function readInitialMuted() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SFX_MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

let muted = readInitialMuted();
const muteListeners = new Set();

function notifyMuteListeners() {
  muteListeners.forEach((fn) => {
    try {
      fn(muted);
    } catch {
      // ignore listener errors
    }
  });
}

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
    masterBus = null;
    noiseCache = null;
  }
  if (audioCtx.state === 'suspended') {
    if (requireRunning) return null;
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getMasterOutput(ctx) {
  if (!masterBus || masterBus.context !== ctx) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(16, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.92, ctx.currentTime);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    masterBus = compressor;
  }
  return masterBus;
}

function getNoiseBuffer(ctx) {
  if (noiseCache && noiseCache.context === ctx) {
    return noiseCache.buffer;
  }
  // 1.5s pre-shaped pinkish-white noise buffer to avoid per-trigger allocations
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.45));
  }
  noiseCache = { context: ctx, buffer };
  return buffer;
}

function playFilteredNoise(
  ctx,
  out,
  {
    start,
    duration,
    filterType = 'bandpass',
    freqStart = 1200,
    freqEnd = freqStart,
    q = 1.2,
    gainPeak = 0.12,
    attack = 0.004,
  }
) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, start);
  filter.frequency.setValueAtTime(Math.max(40, freqStart), start);
  if (freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(attack, duration * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(start, Math.random() * 0.35, duration + 0.02);
  src.stop(start + duration + 0.03);
}

function playTone(
  ctx,
  out,
  {
    start,
    duration,
    type = 'sine',
    freqStart,
    freqEnd = freqStart,
    gainPeak = 0.1,
    attack = 0.005,
    filterType = null,
    filterFreqStart = 2000,
    filterFreqEnd = filterFreqStart,
    filterQ = 1,
  }
) {
  const safeType = type === 'triangle' ? 'triangle' : 'sine';
  const osc = ctx.createOscillator();
  osc.type = safeType;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(attack, duration * 0.45));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  if (filterType) {
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(filterQ, start);
    filter.frequency.setValueAtTime(Math.max(40, filterFreqStart), start);
    if (filterFreqEnd !== filterFreqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, filterFreqEnd),
        start + duration
      );
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(out);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(value) {
  muted = Boolean(value);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SFX_MUTE_STORAGE_KEY, String(muted));
    } catch {
      // ignore storage errors
    }
  }
  notifyMuteListeners();
  return muted;
}

export function toggleSoundMuted() {
  return setSoundMuted(!muted);
}

export function subscribeSoundMuted(listener) {
  if (typeof listener !== 'function') return () => {};
  muteListeners.add(listener);
  return () => muteListeners.delete(listener);
}

/**
 * Main procedural SFX dispatcher.
 * @param {string} type
 */
export function playSfx(type) {
  if (muted) return;

  const isHover = type === 'menu_hover' || type === 'card_hover';
  if (isHover) {
    const nowMs = Date.now();
    if (nowMs - lastHoverTime < 48) return;
    lastHoverTime = nowMs;
  }

  const ctx = getAudioContext({ requireRunning: isHover });
  if (!ctx) return;

  const out = getMasterOutput(ctx);
  const now = ctx.currentTime;

  switch (type) {
    // ---------------------------------------------------------
    // UI & Navigasi (klik mekanis soft-matte 18ms)
    // ---------------------------------------------------------
    case 'tab_switch': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.018,
        filterType: 'bandpass',
        freqStart: 2500,
        freqEnd: 1650,
        q: 2.2,
        gainPeak: 0.11,
        attack: 0.002,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.018,
        type: 'sine',
        freqStart: 260,
        freqEnd: 135,
        gainPeak: 0.08,
        attack: 0.002,
      });
      break;
    }

    case 'modal_open': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.018,
        filterType: 'bandpass',
        freqStart: 2800,
        freqEnd: 1900,
        q: 1.9,
        gainPeak: 0.11,
        attack: 0.002,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.018,
        type: 'sine',
        freqStart: 320,
        freqEnd: 180,
        gainPeak: 0.075,
        attack: 0.002,
      });
      playFilteredNoise(ctx, out, {
        start: now + 0.008,
        duration: 0.045,
        filterType: 'highpass',
        freqStart: 2200,
        freqEnd: 3800,
        q: 0.8,
        gainPeak: 0.045,
        attack: 0.008,
      });
      break;
    }

    case 'menu_hover': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.018,
        filterType: 'bandpass',
        freqStart: 2100,
        freqEnd: 1800,
        q: 2.4,
        gainPeak: 0.032,
        attack: 0.003,
      });
      break;
    }

    case 'card_hover': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.032,
        filterType: 'bandpass',
        freqStart: 2400,
        freqEnd: 3300,
        q: 1.4,
        gainPeak: 0.045,
        attack: 0.005,
      });
      break;
    }

    // ---------------------------------------------------------
    // Interaksi Kartu (gesekan halus saat drag/drop duel & roster)
    // ---------------------------------------------------------
    case 'card_pick': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.068,
        filterType: 'bandpass',
        freqStart: 1300,
        freqEnd: 3200,
        q: 1.4,
        gainPeak: 0.14,
        attack: 0.006,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.042,
        type: 'triangle',
        freqStart: 210,
        freqEnd: 310,
        gainPeak: 0.06,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreqStart: 850,
      });
      break;
    }

    case 'card_drop': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.06,
        filterType: 'bandpass',
        freqStart: 1800,
        freqEnd: 950,
        q: 1.5,
        gainPeak: 0.16,
        attack: 0.003,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.085,
        type: 'sine',
        freqStart: 250,
        freqEnd: 78,
        gainPeak: 0.17,
        attack: 0.003,
      });
      break;
    }

    // ---------------------------------------------------------
    // 4 Kartu Efek Taktis Baru
    // ---------------------------------------------------------
    case 'energy_surge': {
      // Astral Overclock: filtered kinetic windup + bright fifth harmonic chime
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.24,
        filterType: 'bandpass',
        freqStart: 500,
        freqEnd: 3800,
        q: 2.2,
        gainPeak: 0.15,
        attack: 0.03,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.16,
        type: 'sine',
        freqStart: 110,
        freqEnd: 62,
        gainPeak: 0.18,
        attack: 0.008,
      });
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + 0.03 + idx * 0.045,
          duration: 0.26,
          type: 'triangle',
          freqStart: freq,
          gainPeak: 0.085,
          attack: 0.01,
          filterType: 'lowpass',
          filterFreqStart: 2600,
          filterFreqEnd: 1100,
        });
      });
      break;
    }

    case 'ward_deploy': {
      // Ouroboros Ward: deep barrier sub lock + lowpass harmonic shield chord
      playTone(ctx, out, {
        start: now,
        duration: 0.22,
        type: 'sine',
        freqStart: 260,
        freqEnd: 64,
        gainPeak: 0.22,
        attack: 0.005,
      });
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.18,
        filterType: 'lowpass',
        freqStart: 1600,
        freqEnd: 420,
        q: 1.8,
        gainPeak: 0.13,
        attack: 0.005,
      });
      [261.63, 392.0, 523.25, 587.33].forEach((freq) => {
        playTone(ctx, out, {
          start: now + 0.02,
          duration: 0.42,
          type: 'triangle',
          freqStart: freq,
          gainPeak: 0.065,
          attack: 0.035,
          filterType: 'lowpass',
          filterFreqStart: 1400,
          filterFreqEnd: 650,
        });
      });
      break;
    }

    case 'armor_shatter': {
      // Sunder Protocol: heavy sub strike + high-Q crackle + metallic partials
      playTone(ctx, out, {
        start: now,
        duration: 0.24,
        type: 'sine',
        freqStart: 175,
        freqEnd: 38,
        gainPeak: 0.28,
        attack: 0.003,
      });
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.22,
        filterType: 'bandpass',
        freqStart: 2800,
        freqEnd: 680,
        q: 2.6,
        gainPeak: 0.2,
        attack: 0.002,
      });
      [740, 1110, 1495, 2040].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.012,
          duration: 0.22 - idx * 0.025,
          type: 'sine',
          freqStart: freq,
          freqEnd: freq * 0.91,
          gainPeak: 0.065,
          attack: 0.003,
        });
      });
      break;
    }

    case 'break_shatter': {
      // Rush Break BREAK!: deep sub punch + crystalline break + ascending Rush chime
      playTone(ctx, out, {
        start: now,
        duration: 0.28,
        type: 'triangle',
        freqStart: 165,
        freqEnd: 34,
        gainPeak: 0.34,
        attack: 0.002,
      });
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.24,
        filterType: 'bandpass',
        freqStart: 3200,
        freqEnd: 920,
        q: 2.4,
        gainPeak: 0.22,
        attack: 0.002,
      });
      [587.33, 880.0, 1174.66].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + 0.045 + idx * 0.038,
          duration: 0.26,
          type: 'sine',
          freqStart: freq,
          freqEnd: freq * 1.02,
          gainPeak: 0.085,
          attack: 0.005,
        });
      });
      break;
    }

    case 'soul_chime': {
      // Soul Resonance: ethereal Dmaj9 bell bloom
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.28,
        filterType: 'highpass',
        freqStart: 2400,
        freqEnd: 4200,
        q: 0.7,
        gainPeak: 0.045,
        attack: 0.05,
      });
      [293.66, 440.0, 554.37, 659.25, 880.0].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.04,
          duration: 0.56,
          type: idx % 2 === 0 ? 'sine' : 'triangle',
          freqStart: freq,
          gainPeak: 0.065,
          attack: 0.025,
          filterType: 'lowpass',
          filterFreqStart: 2800,
          filterFreqEnd: 1200,
        });
      });
      break;
    }

    // ---------------------------------------------------------
    // Serangan, Heal & Ultimate Unit
    // ---------------------------------------------------------
    case 'attack_slash':
    case 'hit': {
      // Crisp swipe + weighty sub-bass body impact
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.085,
        filterType: 'bandpass',
        freqStart: 800,
        freqEnd: 3400,
        q: 1.5,
        gainPeak: 0.18,
        attack: 0.004,
      });
      playTone(ctx, out, {
        start: now + 0.015,
        duration: 0.18,
        type: 'sine',
        freqStart: 162,
        freqEnd: 35,
        gainPeak: 0.3,
        attack: 0.003,
      });
      playFilteredNoise(ctx, out, {
        start: now + 0.015,
        duration: 0.07,
        filterType: 'lowpass',
        freqStart: 950,
        freqEnd: 280,
        gainPeak: 0.14,
        attack: 0.003,
      });
      break;
    }

    case 'skill_cast': {
      // Crisp tactical arcane/elemental skill chime + filtered sweep
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.16,
        filterType: 'bandpass',
        freqStart: 900,
        freqEnd: 3200,
        q: 1.8,
        gainPeak: 0.13,
        attack: 0.012,
      });
      [440, 659.25, 987.77].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.03,
          duration: 0.24,
          type: 'triangle',
          freqStart: freq,
          freqEnd: freq * 1.03,
          gainPeak: 0.075,
          attack: 0.008,
          filterType: 'lowpass',
          filterFreqStart: 2600,
          filterFreqEnd: 1100,
        });
      });
      break;
    }

    case 'shield_buff': {
      // Guard / barrier lock: deep sub thump + warm harmonic fifth
      playTone(ctx, out, {
        start: now,
        duration: 0.18,
        type: 'sine',
        freqStart: 210,
        freqEnd: 62,
        gainPeak: 0.2,
        attack: 0.004,
      });
      [329.63, 493.88].forEach((freq) => {
        playTone(ctx, out, {
          start: now + 0.015,
          duration: 0.28,
          type: 'triangle',
          freqStart: freq,
          gainPeak: 0.07,
          attack: 0.016,
          filterType: 'lowpass',
          filterFreqStart: 1500,
          filterFreqEnd: 700,
        });
      });
      break;
    }

    case 'all_out_attack': {
      // Dramatic multi-unit finisher impact
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.34,
        filterType: 'bandpass',
        freqStart: 480,
        freqEnd: 3600,
        q: 2.0,
        gainPeak: 0.18,
        attack: 0.02,
      });
      [0, 0.09, 0.18, 0.29].forEach((offset, idx) => {
        playTone(ctx, out, {
          start: now + offset,
          duration: idx === 3 ? 0.55 : 0.18,
          type: 'sine',
          freqStart: 160 + idx * 24,
          freqEnd: 36,
          gainPeak: idx === 3 ? 0.34 : 0.22,
          attack: 0.003,
        });
      });
      [392.0, 587.33, 783.99, 1046.5].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + 0.28 + idx * 0.018,
          duration: 0.6,
          type: 'triangle',
          freqStart: freq,
          gainPeak: 0.075,
          attack: 0.01,
          filterType: 'lowpass',
          filterFreqStart: 3200,
          filterFreqEnd: 1300,
        });
      });
      break;
    }

    case 'heal': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.2,
        filterType: 'bandpass',
        freqStart: 1600,
        freqEnd: 3200,
        q: 1.0,
        gainPeak: 0.045,
        attack: 0.04,
      });
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.045,
          duration: 0.34,
          type: 'sine',
          freqStart: freq,
          gainPeak: 0.075,
          attack: 0.022,
        });
      });
      break;
    }

    case 'ultimate_cutin':
    case 'ultimate': {
      // Phase 1: Sub-filtered tension riser (triangle/sine, zero sawtooth)
      const impactAt = now + 0.56;
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.54,
        filterType: 'bandpass',
        freqStart: 280,
        freqEnd: 2600,
        q: 2.6,
        gainPeak: 0.14,
        attack: 0.12,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.54,
        type: 'triangle',
        freqStart: 110,
        freqEnd: 330,
        gainPeak: 0.12,
        attack: 0.14,
        filterType: 'lowpass',
        filterFreqStart: 320,
        filterFreqEnd: 1600,
      });

      // Phase 2: Sub-bass Rift Drop + Resonasi Metalik
      playTone(ctx, out, {
        start: impactAt,
        duration: 0.85,
        type: 'sine',
        freqStart: 150,
        freqEnd: 26,
        gainPeak: 0.38,
        attack: 0.004,
      });
      playFilteredNoise(ctx, out, {
        start: impactAt,
        duration: 0.65,
        filterType: 'lowpass',
        freqStart: 1700,
        freqEnd: 180,
        q: 1.4,
        gainPeak: 0.24,
        attack: 0.006,
      });
      // Metallic resonance cluster
      [440, 668, 1045, 1510].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: impactAt + idx * 0.008,
          duration: 0.68,
          type: 'sine',
          freqStart: freq,
          freqEnd: freq * 0.96,
          gainPeak: 0.055,
          attack: 0.005,
          filterType: 'bandpass',
          filterFreqStart: freq,
          filterQ: 3.2,
        });
      });
      break;
    }

    // ---------------------------------------------------------
    // Kartu Buff / Debuff / Chaos Existing (Refined Matte Audio)
    // ---------------------------------------------------------
    case 'buff': {
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.048,
          duration: 0.25,
          type: 'triangle',
          freqStart: freq,
          gainPeak: 0.08,
          attack: 0.015,
          filterType: 'lowpass',
          filterFreqStart: 2100,
          filterFreqEnd: 900,
        });
      });
      break;
    }

    case 'debuff': {
      playTone(ctx, out, {
        start: now,
        duration: 0.32,
        type: 'triangle',
        freqStart: 220,
        freqEnd: 68,
        gainPeak: 0.16,
        attack: 0.008,
        filterType: 'lowpass',
        filterFreqStart: 620,
        filterFreqEnd: 180,
      });
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.22,
        filterType: 'bandpass',
        freqStart: 950,
        freqEnd: 280,
        q: 2.2,
        gainPeak: 0.12,
        attack: 0.01,
      });
      break;
    }

    case 'chaos': {
      // Filtered noise anomaly sweep + sub-bass rift (tanpa square/sawtooth)
      [0, 0.06, 0.13].forEach((offset, idx) => {
        playFilteredNoise(ctx, out, {
          start: now + offset,
          duration: 0.055,
          filterType: 'bandpass',
          freqStart: 900 + idx * 850,
          freqEnd: 420 + idx * 300,
          q: 3.4,
          gainPeak: 0.13,
          attack: 0.004,
        });
      });
      playTone(ctx, out, {
        start: now + 0.08,
        duration: 0.42,
        type: 'sine',
        freqStart: 195,
        freqEnd: 40,
        gainPeak: 0.24,
        attack: 0.006,
      });
      break;
    }

    // ---------------------------------------------------------
    // Gacha Sequence
    // ---------------------------------------------------------
    case 'gacha_charge': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.72,
        filterType: 'bandpass',
        freqStart: 320,
        freqEnd: 2900,
        q: 2.8,
        gainPeak: 0.13,
        attack: 0.16,
      });
      [196, 293.66, 392].forEach((freq) => {
        playTone(ctx, out, {
          start: now,
          duration: 0.76,
          type: 'sine',
          freqStart: freq,
          freqEnd: freq * 1.5,
          gainPeak: 0.075,
          attack: 0.18,
          filterType: 'lowpass',
          filterFreqStart: 500,
          filterFreqEnd: 2400,
        });
      });
      break;
    }

    case 'gacha_flip': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.07,
        filterType: 'bandpass',
        freqStart: 1500,
        freqEnd: 3400,
        q: 1.6,
        gainPeak: 0.12,
        attack: 0.004,
      });
      playTone(ctx, out, {
        start: now + 0.015,
        duration: 0.14,
        type: 'sine',
        freqStart: 640,
        freqEnd: 960,
        gainPeak: 0.08,
        attack: 0.008,
      });
      break;
    }

    case 'gacha_sr_reveal': {
      // Sub anchor + harmonic swell Fmaj9 -> golden shimmer
      playTone(ctx, out, {
        start: now,
        duration: 0.9,
        type: 'sine',
        freqStart: 130.81,
        freqEnd: 65.41,
        gainPeak: 0.24,
        attack: 0.04,
      });
      [261.63, 392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + idx * 0.03,
          duration: 1.05,
          type: idx < 3 ? 'triangle' : 'sine',
          freqStart: freq,
          gainPeak: idx < 3 ? 0.068 : 0.05,
          attack: 0.14,
          filterType: 'lowpass',
          filterFreqStart: 360,
          filterFreqEnd: 3600,
        });
      });
      playFilteredNoise(ctx, out, {
        start: now + 0.05,
        duration: 0.85,
        filterType: 'bandpass',
        freqStart: 1200,
        freqEnd: 3600,
        q: 1.4,
        gainPeak: 0.08,
        attack: 0.18,
      });
      break;
    }

    // ---------------------------------------------------------
    // Shop, Equip & Chat
    // ---------------------------------------------------------
    case 'equip_success': {
      playFilteredNoise(ctx, out, {
        start: now,
        duration: 0.03,
        filterType: 'bandpass',
        freqStart: 2200,
        freqEnd: 1400,
        q: 1.8,
        gainPeak: 0.1,
        attack: 0.002,
      });
      playTone(ctx, out, {
        start: now,
        duration: 0.11,
        type: 'sine',
        freqStart: 587.33,
        gainPeak: 0.085,
        attack: 0.005,
      });
      playTone(ctx, out, {
        start: now + 0.055,
        duration: 0.2,
        type: 'sine',
        freqStart: 880,
        gainPeak: 0.095,
        attack: 0.006,
      });
      break;
    }

    case 'purchase': {
      playTone(ctx, out, {
        start: now,
        duration: 0.09,
        type: 'sine',
        freqStart: 240,
        freqEnd: 110,
        gainPeak: 0.12,
        attack: 0.003,
      });
      [523.25, 659.25, 1046.5].forEach((freq, idx) => {
        playTone(ctx, out, {
          start: now + 0.02 + idx * 0.05,
          duration: 0.34,
          type: 'sine',
          freqStart: freq,
          gainPeak: 0.085,
          attack: 0.008,
        });
      });
      break;
    }

    case 'chat_notif': {
      playTone(ctx, out, {
        start: now,
        duration: 0.14,
        type: 'sine',
        freqStart: 640,
        freqEnd: 590,
        gainPeak: 0.085,
        attack: 0.008,
      });
      playTone(ctx, out, {
        start: now + 0.045,
        duration: 0.16,
        type: 'triangle',
        freqStart: 880,
        gainPeak: 0.045,
        attack: 0.008,
        filterType: 'lowpass',
        filterFreqStart: 1800,
      });
      break;
    }

    default:
      break;
  }
}
