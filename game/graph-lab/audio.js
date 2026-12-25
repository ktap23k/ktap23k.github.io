/* =========================================================
   GRAPH LAB — ÂM THANH (WebAudio, không cần file)
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'graphlab_v1_muted';
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage bị chặn */ }

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, { type = 'sine', vol = 0.1, slide = 0, delay = 0 } = {}) {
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

  // Thang ngũ cung: mỗi bước đúng liên tiếp lên một nốt
  const SCALE = [392, 440, 523, 587, 659, 784, 880, 1046, 1175, 1318];

  window.GraphSfx = {
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    step(i) {
      const f = SCALE[Math.max(0, Math.min(SCALE.length - 1, i || 0))];
      tone(f, 0.11, { type: 'triangle', vol: 0.1 });
      tone(f * 2, 0.07, { type: 'sine', vol: 0.03, delay: 0.02 });
    },
    pick: () => tone(560, 0.05, { type: 'triangle', vol: 0.06 }),
    remove: () => tone(400, 0.11, { type: 'triangle', vol: 0.07, slide: -170 }),
    wrong() {
      tone(196, 0.13, { type: 'sawtooth', vol: 0.05 });
      tone(147, 0.17, { type: 'sawtooth', vol: 0.05, delay: 0.07 });
    },
    warn: () => tone(330, 0.2, { type: 'triangle', vol: 0.08, slide: -60 }),
    hint: () => tone(700, 0.22, { type: 'sine', vol: 0.09, slide: 240 }),
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, { type: 'triangle', vol: 0.1, delay: i * 0.09 }));
    },
    star: i => tone(880 + i * 180, 0.2, { type: 'triangle', vol: 0.1 }),
  };
})();
