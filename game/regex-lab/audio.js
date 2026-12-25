/* =========================================================
   REGEX LAB — ÂM THANH (WebAudio, không cần file)
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'regexlab_v1_muted';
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
    let c;
    try { c = ac(); } catch (e) { return; }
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

  window.RegexSfx = {
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    /** Một chuỗi vừa chuyển sang đạt: nốt cao dần theo số chuỗi đã đạt. */
    pass: n => tone(440 + Math.min(n, 12) * 38, 0.06, { type: 'triangle', vol: 0.05 }),
    /** Mọi chuỗi đều đạt, chờ nộp. */
    ready() {
      tone(660, 0.09, { type: 'sine', vol: 0.07 });
      tone(880, 0.14, { type: 'sine', vol: 0.07, delay: 0.08 });
    },
    key: () => tone(320, 0.035, { type: 'square', vol: 0.02 }),
    wrong: () => tone(170, 0.16, { type: 'sawtooth', vol: 0.05 }),
    hint: () => tone(740, 0.22, { type: 'sine', vol: 0.08, slide: 220 }),
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.09 }));
    },
    star: i => tone(880 + i * 180, 0.2, { type: 'triangle', vol: 0.1 }),
  };
})();
