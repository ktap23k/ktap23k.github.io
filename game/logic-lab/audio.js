/* =========================================================
   LOGIC LAB — ÂM THANH (WebAudio, không cần file)
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'logiclab_v1_muted';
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

  window.LogicSfx = {
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    pick: () => tone(520, 0.06, { type: 'triangle', vol: 0.07 }),
    place() {
      tone(300, 0.07, { type: 'triangle', vol: 0.12 });
      tone(600, 0.1, { type: 'sine', vol: 0.08, delay: 0.04 });
    },
    remove: () => tone(420, 0.1, { type: 'triangle', vol: 0.07, slide: -180 }),
    toggleOn: () => tone(880, 0.05, { type: 'square', vol: 0.035 }),
    toggleOff: () => tone(620, 0.05, { type: 'square', vol: 0.035 }),
    wrong: () => tone(170, 0.16, { type: 'sawtooth', vol: 0.06 }),
    tick: i => tone(660 + i * 55, 0.07, { type: 'sine', vol: 0.07 }),
    hint: () => tone(740, 0.22, { type: 'sine', vol: 0.09, slide: 220 }),
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.09 }));
    },
    star: i => tone(880 + i * 180, 0.2, { type: 'triangle', vol: 0.1 }),
  };
})();
