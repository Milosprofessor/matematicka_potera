/* ============================================================
   Matematička potera — Web Audio sintetizator zvučnih efekata
   100% bez spoljnih audio fajlova; radi offline.
   ============================================================ */
(function (root) {
  'use strict';

  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('matematicka_potera_muted') === '1';
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.12, type = 'sine', gainVal = 0.12, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const Sound = {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      try { localStorage.setItem('matematicka_potera_muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    click: () => tone(520, 0.05, 'triangle', 0.07),
    lock: () => { tone(440, 0.07, 'sine', 0.09); tone(660, 0.09, 'sine', 0.09, 0.05); },
    correct: () => { tone(523.25, 0.11, 'triangle', 0.12); tone(659.25, 0.12, 'triangle', 0.12, 0.07); tone(783.99, 0.18, 'triangle', 0.13, 0.14); },
    wrong: () => { tone(230, 0.16, 'sawtooth', 0.09); tone(185, 0.24, 'sawtooth', 0.09, 0.12); },
    tick: () => tone(880, 0.04, 'sine', 0.05),
    chaserStep: () => { tone(165, 0.18, 'sawtooth', 0.1); tone(145, 0.22, 'triangle', 0.1, 0.1); },
    pushback: () => { tone(587.33, 0.1, 'triangle', 0.12); tone(880, 0.16, 'triangle', 0.14, 0.09); },
    caught: () => { tone(240, 0.2, 'sawtooth', 0.11); tone(180, 0.25, 'sawtooth', 0.11, 0.18); tone(120, 0.45, 'sawtooth', 0.12, 0.36); },
    victory: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, i === 3 ? 0.42 : 0.14, 'triangle', 0.13, i * 0.1);
      });
    }
  };

  root.Sound = Sound;
})(typeof window !== 'undefined' ? window : globalThis);
