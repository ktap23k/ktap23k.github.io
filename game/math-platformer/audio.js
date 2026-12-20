/* =========================================================
   MATH JUMP ADVENTURE — SOUND EFFECTS (WebAudio, no assets)
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'mathjump_v2_muted';
  let ctx = null;
  let muted = localStorage.getItem(KEY) === '1';

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, { type = 'square', vol = 0.12, slide = 0, delay = 0 } = {}) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  window.Sfx = {
    unlock: ac,
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      localStorage.setItem(KEY, muted ? '1' : '0');
      return muted;
    },
    jump: () => tone(330, 0.12, { slide: 260, vol: 0.07 }),
    orb() {
      tone(660, 0.09, { type: 'triangle', vol: 0.14 });
      tone(990, 0.14, { type: 'triangle', vol: 0.12, delay: 0.07 });
    },
    blocked: () => tone(180, 0.12, { type: 'sawtooth', vol: 0.05 }),
    wrong() {
      tone(220, 0.18, { type: 'sawtooth', vol: 0.08 });
      tone(160, 0.28, { type: 'sawtooth', vol: 0.08, delay: 0.14 });
    },
    door() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.12, delay: i * 0.08 }));
    },
    death: () => tone(440, 0.4, { type: 'square', vol: 0.08, slide: -360 }),
    star: i => tone(880 + i * 220, 0.22, { type: 'triangle', vol: 0.13 }),
    hint: () => tone(740, 0.2, { type: 'sine', vol: 0.12, slide: 200 }),
  };
})();
