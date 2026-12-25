/* =========================================================
   MATH JUMP ADVENTURE — ENGINE
   ---------------------------------------------------------
   - Fixed 120 Hz physics step (same speed on 60/120/144 Hz).
   - Units: pixels and seconds. Logical view height = 540;
     view width follows the canvas's aspect ratio. On tall
     canvases (portrait phones) the width stops shrinking at
     MIN_VIEW_W and extra sky is shown above the level instead.
   ========================================================= */
(function () {
  'use strict';

  const M = window.MathLevels;
  const Sfx = window.Sfx;
  const G = M.GROUND_Y;
  const VIEW_H = 540;
  const MIN_VIEW_W = 600; // keeps ~1.4 s of running visible ahead of the fox
  const STEP = 1 / 120;
  const SAVE_KEY = 'mathjump_v2';
  const ROTATE_HINT_KEY = 'mathjump_rotate_hint';
  const coarsePointer = window.matchMedia('(pointer: coarse)');

  const P = {
    gravity: 2300,
    holdGravity: 0.55,   // lighter gravity while rising + holding jump
    jumpV: 720,
    cut: 0.45,           // vy multiplier when jump is released early
    run: 290,
    accelGround: 2600,
    accelAir: 1700,
    decel: 2800,
    maxFall: 1100,
    coyote: 0.1,
    buffer: 0.13,
  };

  const OP_COLORS = {
    '+': ['#22c55e', '#15803d'],
    '−': ['#3b82f6', '#1d4ed8'],
    '×': ['#f97316', '#c2410c'],
    '÷': ['#a855f7', '#7e22ce'],
  };

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const menuEl = $('menu');
  const stageEl = $('stage');
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const hud = {
    level: $('hudLevel'), time: $('hudTime'), value: $('hudValue'),
    target: $('hudTarget'), targetBox: $('hudTargetBox'), chain: $('hudChain'),
  };
  const toastEl = $('toast');
  const pauseScreen = $('pauseScreen');
  const doneScreen = $('doneScreen');
  const hintBtn = $('hintBtn');
  const soundBtn = $('soundBtn');

  /* ---------- Progress ---------- */
  function loadProgress() {
    try {
      const p = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (p && p.stars) return { stars: p.stars, best: p.best || {} };
    } catch (e) { /* ignore */ }
    return { stars: {}, best: {} };
  }
  let progress = loadProgress();
  function saveProgress() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (e) { /* private mode */ }
  }
  const isUnlocked = id => id === 0 || (progress.stars[id - 1] || 0) > 0;
  function nextLevelId() {
    for (let i = 0; i < M.TOTAL; i++) if (!progress.stars[i]) return i;
    return M.TOTAL - 1;
  }

  /* ---------- State ---------- */
  let screen = 'menu'; // menu | play | pause | done
  let lvl = null;
  let S = null;
  let player = null;
  let viewW = 960;
  let skyH = 0; // extra sky above y = 0 (tall canvases only)
  let scale = 1;

  const input = { left: false, right: false, jump: false, jumpQueued: false, jumpReleased: false };

  function makePlayer() {
    return {
      x: 0, y: 0, w: 28, h: 38, vx: 0, vy: 0,
      onGround: false, coyote: 0, buffer: 0, jumping: false,
      facing: 1, squash: 0, mover: null, runAnim: 0, bubblePop: 0, alive: true,
    };
  }

  /* ---------- Level flow ---------- */
  function startLevel(id) {
    lvl = M.build(id);
    S = {
      id, section: 0, value: 0, history: [], time: 0, t: 0,
      deaths: 0, wrongDoors: 0, hintUsed: false, hintSection: -1,
      cam: 0, shake: 0, freeze: 0, pendingReset: null,
      particles: [], floaters: [], blockedMsgAt: -10, hudClock: 0,
    };
    player = makePlayer();
    hintBtn.classList.remove('is-used');
    showScreen('play');
    window.scrollTo({ top: 0, behavior: 'instant' });
    resize();
    resetSection();
    S.cam = clampCam(player.x - viewW * 0.3);
    updateHud(true);
  }

  function resetSection() {
    const sec = lvl.sections[S.section];
    S.value = sec.startVal;
    S.history = [{ val: sec.startVal }];
    lvl.orbs.forEach(o => { if (o.section === S.section) { o.taken = false; o.disabled = false; } });
    lvl.barriers.forEach(b => { if (b.section === S.section) b.open = false; });
    Object.assign(player, {
      x: sec.spawnX, y: G - player.h, vx: 0, vy: 0, onGround: true,
      coyote: 0, buffer: 0, jumping: false, mover: null, alive: true, facing: 1,
    });
    input.jumpQueued = false;
    updateHud(true);
  }

  function currentSection() { return lvl.sections[S.section]; }

  /* ---------- Physics ---------- */
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Closed doors and barriers block the full height so they can't be hopped over.
  function blockers() {
    const list = [];
    lvl.barriers.forEach(b => { if (!b.open) list.push({ x: b.x, y: -400, w: b.w, h: G + 400, barrier: b }); });
    lvl.doors.forEach(d => { if (!d.open) list.push({ x: d.x, y: -400, w: d.w, h: G + 400, door: d }); });
    return list;
  }

  function update(dt) {
    S.t += dt;
    updateFx(dt);

    if (S.freeze > 0) {
      S.freeze -= dt;
      if (S.freeze <= 0 && S.pendingReset) {
        const fn = S.pendingReset;
        S.pendingReset = null;
        fn();
      }
      return;
    }

    S.time += dt;
    S.hudClock += dt;
    if (S.hudClock > 0.25) { S.hudClock = 0; hud.time.textContent = fmtTime(S.time); }

    // Moving platforms
    lvl.movers.forEach(m => {
      const prev = m.x;
      m.x = m.x0 + Math.sin(S.t * m.speed + m.phase) * m.range;
      m.dx = m.x - prev;
    });

    const p = player;
    p.coyote = Math.max(0, p.coyote - dt);
    p.buffer = Math.max(0, p.buffer - dt);
    p.squash *= Math.pow(0.0005, dt);
    p.bubblePop = Math.max(0, p.bubblePop - dt);

    // Horizontal movement
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir) {
      const acc = p.onGround ? P.accelGround : P.accelAir;
      p.vx += dir * acc * dt;
      p.vx = Math.max(-P.run, Math.min(P.run, p.vx));
      p.facing = dir;
    } else {
      const d = P.decel * dt;
      p.vx = Math.abs(p.vx) <= d ? 0 : p.vx - Math.sign(p.vx) * d;
    }
    if (p.onGround && Math.abs(p.vx) > 10) p.runAnim += dt * Math.abs(p.vx) * 0.06;

    // Ride moving platform
    if (p.mover && p.onGround) p.x += p.mover.dx;

    // Jump (buffered + coyote time)
    if (input.jumpQueued) { p.buffer = P.buffer; input.jumpQueued = false; }
    if (p.buffer > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = -P.jumpV;
      p.onGround = false;
      p.coyote = 0;
      p.buffer = 0;
      p.jumping = true;
      p.squash = -0.22;
      Sfx.jump();
    }
    if (input.jumpReleased) {
      if (p.jumping && p.vy < 0) p.vy *= P.cut;
      input.jumpReleased = false;
    }

    const rising = p.vy < 0;
    const g = P.gravity * (p.jumping && input.jump && rising ? P.holdGravity : 1);
    p.vy = Math.min(P.maxFall, p.vy + g * dt);

    const solidsX = lvl.solids.filter(s => !s.oneWay).concat(blockers());

    // X axis
    p.x += p.vx * dt;
    for (const s of solidsX) {
      if (!overlap(p, s)) continue;
      if (p.x + p.w / 2 < s.x + s.w / 2) p.x = s.x - p.w; else p.x = s.x + s.w;
      p.vx = 0;
      if (s.barrier && S.t - S.blockedMsgAt > 2) {
        S.blockedMsgAt = S.t;
        Sfx.blocked();
        toast('Chọn 1 quả cầu ở ngã rẽ này để mở cổng!', 'bad', 1800);
      }
      if (s.door) touchDoor(s.door);
    }
    p.x = Math.max(0, Math.min(lvl.width - p.w, p.x));

    // Y axis
    const wasGround = p.onGround;
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    p.mover = null;

    const oneWays = lvl.solids.filter(s => s.oneWay).concat(lvl.movers);
    for (const s of solidsX) {
      if (!overlap(p, s)) continue;
      if (p.vy > 0) { p.y = s.y - p.h; p.vy = 0; p.onGround = true; }
      else if (p.vy < 0) { p.y = s.y + s.h; p.vy = 0; }
    }
    if (p.vy >= 0) {
      for (const s of oneWays) {
        const withinX = p.x + p.w > s.x + 2 && p.x < s.x + s.w - 2;
        if (withinX && prevBottom <= s.y + 1 && p.y + p.h >= s.y) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
          if (s.dx !== undefined) p.mover = s;
        }
      }
    }

    if (p.onGround) {
      if (!wasGround) { p.squash = 0.28; dust(p.x + p.w / 2, p.y + p.h, 6); }
      p.jumping = false;
    } else if (wasGround && p.vy >= 0) {
      p.coyote = P.coyote;
    }

    // Hazards
    if (p.y > VIEW_H + 60) return die('Rơi xuống vực rồi!');
    const hit = { x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 6 };
    if (lvl.spikes.some(s => overlap(hit, { x: s.x + 4, y: s.y + 6, w: s.w - 8, h: s.h - 6 }))) {
      return die('Ái! Gai nhọn!');
    }

    // Orbs
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    for (const o of lvl.orbs) {
      if (o.taken || o.disabled || o.section !== S.section) continue;
      const nx = Math.max(p.x, Math.min(o.x, p.x + p.w));
      const ny = Math.max(p.y, Math.min(o.y, p.y + p.h));
      if ((nx - o.x) ** 2 + (ny - o.y) ** 2 < o.r * o.r) takeOrb(o);
    }

    // Camera (looks ahead in the facing direction)
    const target = pcx - viewW * 0.4 + p.facing * 60;
    S.cam += (target - S.cam) * Math.min(1, dt * 5);
    S.cam = clampCam(S.cam);
    void pcy;
  }

  function clampCam(c) {
    return Math.max(0, Math.min(Math.max(0, lvl.width - viewW), c));
  }

  /* ---------- Game events ---------- */
  function takeOrb(o) {
    const before = S.value;
    const after = M.OPS[o.op](before, o.n);
    S.value = after;
    o.taken = true;
    lvl.orbs.forEach(other => { if (other.fork === o.fork && other !== o) other.disabled = true; });
    const barrier = lvl.barriers.find(b => b.fork === o.fork);
    if (barrier) {
      barrier.open = true;
      burst(barrier.x + barrier.w / 2, G - 160, '#a5f3fc', 26, 220);
    }
    S.history.push({ op: `${o.op}${o.n}`, val: after });
    floater(o.x, o.y - 30, `${before} ${o.op} ${o.n} = ${after}`, OP_COLORS[o.op][0]);
    burst(o.x, o.y, OP_COLORS[o.op][0], 22, 260);
    player.bubblePop = 0.35;
    Sfx.orb();
    updateHud(true);

    const sec = currentSection();
    const forksDone = lvl.orbs.filter(x => x.section === S.section && x.taken).length;
    if (forksDone === sec.forks && after === sec.target) {
      toast(`Chuẩn rồi! Mang số ${after} tới cửa 🎯`, 'good', 1800);
    }
  }

  function touchDoor(door) {
    if (door.open || S.freeze > 0 || door.section !== S.section) return;
    if (S.value === door.target) {
      door.open = true;
      Sfx.door();
      burst(door.x + door.w / 2, door.y + 40, '#fde047', 40, 320);
      S.shake = 0.15;
      if (door.final) {
        S.freeze = 0.7;
        S.pendingReset = finishLevel;
        toast('Về đích! 🏁', 'good', 1200);
      } else {
        S.section++;
        S.history = [{ val: S.value }];
        toast(`Cửa mở! Đoạn ${S.section + 1}/${lvl.sections.length}`, 'good', 1600);
        updateHud(true);
      }
    } else {
      S.wrongDoors++;
      door.flash = 1;
      S.shake = 0.3;
      Sfx.wrong();
      player.vx = -320;
      player.vy = -380;
      player.onGround = false;
      toast(`Bạn mang ${S.value}, cửa cần ${door.target}. Làm lại đoạn này nhé!`, 'bad', 2400);
      S.freeze = 1.4;
      S.pendingReset = resetSection;
    }
  }

  function die(msg) {
    if (S.freeze > 0) return;
    S.deaths++;
    Sfx.death();
    burst(player.x + player.w / 2, Math.min(player.y + player.h / 2, VIEW_H - 20), '#f97316', 30, 300);
    player.alive = false;
    S.shake = 0.25;
    toast(`${msg} Quay lại đầu đoạn.`, 'bad', 1500);
    S.freeze = 0.9;
    S.pendingReset = resetSection;
  }

  function useHint() {
    if (screen !== 'play' || !S) return;
    if (S.hintSection === S.section) {
      toast('Gợi ý đang hiện: đi theo quả cầu có mũi tên ✨', '', 1800);
      return;
    }
    S.hintUsed = true;
    S.hintSection = S.section;
    hintBtn.classList.add('is-used');
    Sfx.hint();
    toast('Gợi ý: chọn các quả cầu có mũi tên vàng ✨ (mất ⭐ thứ 2)', '', 2400);
  }

  function rewind() {
    if (screen !== 'play' || !S || S.freeze > 0) return;
    toast('Làm lại đoạn này', '', 1000);
    resetSection();
  }

  function finishLevel() {
    const stars = 1 + (S.wrongDoors === 0 && !S.hintUsed ? 1 : 0) + (S.deaths === 0 ? 1 : 0);
    const prev = progress.stars[S.id] || 0;
    progress.stars[S.id] = Math.max(prev, stars);
    if (!progress.best[S.id] || S.time < progress.best[S.id]) progress.best[S.id] = Math.round(S.time * 10) / 10;
    saveProgress();

    $('doneTitle').textContent = S.id === M.TOTAL - 1 ? '🏆 Bạn đã phá đảo!' : `Hoàn thành màn ${lvl.code}!`;
    $('doneStars').innerHTML = [0, 1, 2].map(i =>
      `<span class="${i < stars ? '' : 'off'}" style="animation-delay:${0.15 + i * 0.25}s">⭐</span>`).join('');
    const doorText = S.wrongDoors ? `sai ${S.wrongDoors} lần` : 'không sai lần nào';
    $('doneList').innerHTML = [
      `<li class="ok">Về đích trong ${fmtTime(S.time)}</li>`,
      `<li class="${S.wrongDoors === 0 && !S.hintUsed ? 'ok' : 'no'}">Mở cửa: ${doorText}${S.hintUsed ? ', có dùng gợi ý' : ''}</li>`,
      `<li class="${S.deaths === 0 ? 'ok' : 'no'}">${S.deaths ? `Ngã ${S.deaths} lần` : 'Không ngã lần nào'}</li>`,
    ].join('');
    for (let i = 0; i < stars; i++) setTimeout(() => Sfx.star(i), 250 + i * 250);

    const nextBtn = $('nextBtn');
    nextBtn.hidden = S.id >= M.TOTAL - 1;
    nextBtn.textContent = (S.id + 1) % M.LEVELS_PER_WORLD === 0 ? 'Thế giới mới →' : 'Màn tiếp →';
    showScreen('done');
  }

  /* ---------- Effects ---------- */
  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.7 + Math.random() * 0.4, age: 0, color, size: 3 + Math.random() * 3, g: 700 });
    }
  }
  function dust(x, y, count) {
    for (let i = 0; i < count; i++) {
      S.particles.push({ x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60, life: 0.4, age: 0, color: 'rgba(160,130,100,0.6)', size: 2 + Math.random() * 3, g: 200 });
    }
  }
  function floater(x, y, text, color) {
    S.floaters.push({ x, y, text, color, age: 0, life: 1.6 });
  }
  function updateFx(dt) {
    S.shake = Math.max(0, S.shake - dt);
    lvl.doors.forEach(d => { d.flash = Math.max(0, (d.flash || 0) - dt); });
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const q = S.particles[i];
      q.age += dt;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.age >= q.life) S.particles.splice(i, 1);
    }
    for (let i = S.floaters.length - 1; i >= 0; i--) {
      const f = S.floaters[i];
      f.age += dt;
      f.y -= 30 * dt;
      if (f.age >= f.life) S.floaters.splice(i, 1);
    }
  }

  /* ---------- HUD ---------- */
  let lastHudValue = null;
  function updateHud() {
    if (!S) return;
    const sec = currentSection();
    hud.level.innerHTML = `${lvl.code}<span class="mj-long"> · ${lvl.world.name}</span>`;
    hud.time.textContent = fmtTime(S.time);
    hud.value.textContent = S.value;
    hud.target.textContent = sec.target;
    hud.targetBox.classList.toggle('mj-goal--match', S.value === sec.target);
    if (lastHudValue !== null && lastHudValue !== S.value) {
      hud.value.classList.remove('pop');
      void hud.value.offsetWidth;
      hud.value.classList.add('pop');
    }
    lastHudValue = S.value;
    const parts = S.history.map((h, i) => (i === 0 ? `${h.val}` : `<span class="op">${h.op}</span> → ${h.val}`));
    hud.chain.innerHTML = S.history.length > 1 ? parts.join(' → ') : `Đoạn ${S.section + 1}/${lvl.sections.length}: bắt đầu với số ${S.value}`;
  }

  function fmtTime(t) {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  let toastTimer = 0;
  function toast(msg, kind = '', ms = 1600) {
    toastEl.textContent = msg;
    toastEl.className = `mj-toast show${kind ? ` mj-toast--${kind}` : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  /* ---------- Rendering ---------- */
  function render() {
    const th = lvl.world.theme;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    drawBackground(th);

    let sx = 0;
    let sy = 0;
    if (S.shake > 0) { sx = (Math.random() - 0.5) * 10; sy = (Math.random() - 0.5) * 10; }
    ctx.save();
    ctx.translate(-Math.round(S.cam) + sx, skyH + sy);

    const minX = S.cam - 120;
    const maxX = S.cam + viewW + 120;
    const visible = o => o.x + (o.w || 0) > minX && o.x < maxX;

    lvl.signs.filter(visible).forEach(drawSign);
    lvl.solids.filter(visible).forEach(s => (s.kind === 'ground' ? drawGround(s, th) : drawPlatform(s, th)));
    lvl.movers.filter(visible).forEach(m => drawPlatform(m, th, true));
    lvl.spikes.filter(visible).forEach(drawSpike);
    lvl.barriers.filter(visible).forEach(drawBarrier);
    lvl.doors.filter(visible).forEach(drawDoor);
    lvl.orbs.filter(visible).forEach(drawOrb);

    if (player.alive) drawFox(player);

    S.particles.forEach(q => {
      ctx.globalAlpha = Math.max(0, 1 - q.age / q.life);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    });
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    S.floaters.forEach(f => {
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      ctx.font = '800 20px Inter, system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15,23,42,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = '#fff';
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBackground(th) {
    const sky = ctx.createLinearGradient(0, 0, 0, skyH + VIEW_H);
    sky.addColorStop(0, th.sky[0]);
    sky.addColorStop(1, th.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, skyH + VIEW_H);

    if (th.dark) {
      for (let i = 0; i < 40; i++) {
        const x = ((i * 137.5 - S.cam * 0.05) % (viewW + 40) + viewW + 40) % (viewW + 40) - 20;
        const y = (i * 71) % 300 + 10;
        ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(S.t * 1.5 + i));
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 6; i++) {
        const span = viewW + 300;
        const x = ((i * 290 - S.cam * 0.12 + S.t * 10) % span + span) % span - 150;
        const y = 50 + (i * 53) % 140;
        cloud(x, y, 60 + (i % 3) * 25);
      }
    }

    ctx.save();
    ctx.translate(0, skyH);
    hills(th.far, 0.18, 330, 60, 0.004);
    hills(th.near, 0.4, 390, 45, 0.007);
    ctx.restore();
  }

  function hills(color, parallax, base, amp, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= viewW + 10; x += 10) {
      const wx = x + S.cam * parallax;
      const y = base - (Math.sin(wx * freq) * amp + Math.sin(wx * freq * 2.7 + 1.3) * amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(viewW, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }

  function cloud(x, y, w) {
    ctx.beginPath();
    ctx.arc(x, y, w * 0.28, 0, Math.PI * 2);
    ctx.arc(x + w * 0.3, y - w * 0.12, w * 0.34, 0, Math.PI * 2);
    ctx.arc(x + w * 0.62, y, w * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGround(s, th) {
    ctx.fillStyle = th.dirt;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = th.dirtDark;
    for (let x = Math.ceil(s.x / 40) * 40; x < s.x + s.w - 8; x += 40) {
      const k = (x * 31) % 97;
      ctx.fillRect(x + (k % 20), s.y + 30 + (k % 50), 8, 6);
    }
    ctx.fillStyle = th.top;
    ctx.fillRect(s.x, s.y, s.w, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(s.x, s.y, s.w, 3);
  }

  function drawPlatform(s, th, moving) {
    ctx.fillStyle = th.plat;
    roundRect(s.x, s.y, s.w, s.h, 6);
    ctx.fill();
    ctx.fillStyle = th.platTop;
    roundRect(s.x, s.y, s.w, 7, 4);
    ctx.fill();
    if (moving) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 3; i++) ctx.fillRect(s.x + s.w / 2 - 14 + i * 12, s.y + 10, 4, 4);
    }
  }

  function drawSpike(s) {
    const n = Math.max(1, Math.round(s.w / 16));
    const w = s.w / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(s.x + i * w, s.y + s.h);
      ctx.lineTo(s.x + i * w + w / 2, s.y);
      ctx.lineTo(s.x + (i + 1) * w, s.y + s.h);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(s.x + i * w + w / 2 - 2, s.y + 6);
      ctx.lineTo(s.x + i * w + w / 2, s.y);
      ctx.lineTo(s.x + i * w + w / 2 + 2, s.y + 6);
      ctx.fill();
    }
  }

  function drawSign(sg) {
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    const text = (coarsePointer.matches && sg.touchText) || sg.text;
    const tw = ctx.measureText(text).width + 24;
    const x = sg.x;
    ctx.fillStyle = '#7c4a24';
    ctx.fillRect(x - 3, G - 70, 6, 70);
    ctx.fillStyle = '#d6a064';
    roundRect(x - tw / 2, G - 108, tw, 38, 8);
    ctx.fill();
    ctx.strokeStyle = '#7c4a24';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#3b2412';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, G - 89);
  }

  function drawBarrier(b) {
    if (b.open) return;
    const t = S.t;
    const grad = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    grad.addColorStop(0, 'rgba(125,211,252,0.15)');
    grad.addColorStop(0.5, 'rgba(165,243,252,0.75)');
    grad.addColorStop(1, 'rgba(125,211,252,0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(b.x, -skyH, b.w, G + skyH);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 6; i++) {
      const y = ((t * 120 + i * 80) % G);
      ctx.fillRect(b.x + 6, y, b.w - 12, 14);
    }
    const cy = G - 290;
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', b.x + b.w / 2, cy + 1);
  }

  function drawDoor(d) {
    const cx = d.x + d.w / 2;
    // Arch frame
    ctx.fillStyle = '#57534e';
    roundRect(d.x - 10, d.y - 10, d.w + 20, d.h + 10, 30);
    ctx.fill();
    if (d.open) {
      ctx.fillStyle = '#fef3c7';
      roundRect(d.x, d.y, d.w, d.h, 24);
      ctx.fill();
      ctx.fillStyle = 'rgba(253,224,71,0.35)';
      ctx.beginPath();
      ctx.arc(cx, d.y + d.h / 2, 60 + Math.sin(S.t * 4) * 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = d.flash > 0 && Math.floor(d.flash * 10) % 2 === 0 ? '#dc2626' : '#a16207';
      roundRect(d.x, d.y, d.w, d.h, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, d.y + 6);
      ctx.lineTo(cx, d.y + d.h);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx + 14, d.y + d.h * 0.58, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Target plaque
    const txt = String(d.target);
    ctx.font = '800 26px Inter, system-ui, sans-serif';
    const pw = Math.max(62, ctx.measureText(txt).width + 26);
    const match = !d.open && d.section === S.section && S.value === d.target;
    ctx.fillStyle = d.open ? '#16a34a' : match ? '#16a34a' : '#1f2937';
    roundRect(cx - pw / 2, d.y - 62, pw, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, cx, d.y - 41);
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(d.final ? '🏁 ĐÍCH' : '🎯 CỬA', cx, d.y - 72);
  }

  function drawOrb(o) {
    if (o.taken) return;
    const bob = Math.sin(S.t * 3 + o.x * 0.01) * 4;
    const y = o.y + bob;
    const [c1, c2] = OP_COLORS[o.op];
    ctx.globalAlpha = o.disabled ? 0.28 : 1;

    if (!o.disabled) {
      ctx.fillStyle = c1 + '33';
      ctx.beginPath();
      ctx.arc(o.x, y, o.r + 9 + Math.sin(S.t * 5) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const grad = ctx.createRadialGradient(o.x - 6, y - 8, 4, o.x, y, o.r);
    grad.addColorStop(0, o.disabled ? '#d1d5db' : '#ffffff');
    grad.addColorStop(0.25, o.disabled ? '#9ca3af' : c1);
    grad.addColorStop(1, o.disabled ? '#6b7280' : c2);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(o.x, y, o.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = `800 ${String(o.n).length > 1 ? 15 : 17}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${o.op}${o.n}`, o.x, y + 1);
    ctx.globalAlpha = 1;

    // Hint arrow
    if (!o.disabled && S.hintSection === o.section) {
      const forkIdx = Number(o.fork.split('-')[1]);
      if (lvl.sections[o.section].solution[forkIdx] === o.choice) {
        const ay = y - o.r - 18 + Math.sin(S.t * 6) * 4;
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x - 10, ay - 10);
        ctx.lineTo(o.x + 10, ay - 10);
        ctx.lineTo(o.x, ay + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function drawFox(p) {
    const cx = p.x + p.w / 2;
    const by = p.y + p.h;
    const sq = p.squash;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(p.facing * (1 + sq * 0.5), 1 - sq * 0.5);

    const orange = '#f97316';
    const dark = '#c2410c';
    const cream = '#fff7ed';

    // Tail
    const wag = Math.sin(S.t * 8) * 0.15;
    ctx.save();
    ctx.translate(-11, -14);
    ctx.rotate(-0.6 + wag);
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.ellipse(-8, 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(-17, 0, 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Legs
    const run = p.onGround && Math.abs(p.vx) > 10;
    const l = run ? Math.sin(p.runAnim) * 4 : 0;
    ctx.fillStyle = dark;
    ctx.fillRect(-7 + l, -6, 5, 6);
    ctx.fillRect(3 - l, -6, 5, 6);

    // Body
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.ellipse(0, -14, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(4, -12, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.arc(3, -29, 11, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    [[-5, -36], [7, -38]].forEach(([ex, ey]) => {
      ctx.fillStyle = orange;
      ctx.beginPath();
      ctx.moveTo(ex - 5, ey + 4);
      ctx.lineTo(ex, ey - 9);
      ctx.lineTo(ex + 5, ey + 4);
      ctx.fill();
      ctx.fillStyle = '#431407';
      ctx.beginPath();
      ctx.moveTo(ex - 2, ey - 2);
      ctx.lineTo(ex, ey - 9);
      ctx.lineTo(ex + 2, ey - 2);
      ctx.fill();
    });
    // Snout
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(10, -26, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(15, -27, 2, 0, Math.PI * 2);
    ctx.fill();
    // Eye (blinks)
    const blink = Math.sin(S.t * 1.3) > 0.985;
    ctx.fillStyle = '#1f2937';
    if (blink) ctx.fillRect(4, -32, 5, 1.5);
    else {
      ctx.beginPath();
      ctx.arc(6.5, -31.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(7, -33, 1.2, 1.2);
    }
    ctx.restore();

    // Number bubble (not mirrored)
    const sec = currentSection();
    const match = S.value === sec.target;
    const txt = String(S.value);
    const pop = 1 + p.bubblePop * 1.2;
    ctx.save();
    ctx.translate(cx, p.y - 26);
    ctx.scale(pop, pop);
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    const w = Math.max(34, ctx.measureText(txt).width + 18);
    ctx.fillStyle = match ? '#16a34a' : '#ffffff';
    ctx.strokeStyle = match ? '#14532d' : '#f97316';
    ctx.lineWidth = 3;
    roundRect(-w / 2, -14, w, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, 14);
    ctx.lineTo(0, 21);
    ctx.lineTo(5, 14);
    ctx.fillStyle = match ? '#14532d' : '#f97316';
    ctx.fill();
    ctx.fillStyle = match ? '#fff' : '#1f2937';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 1);
    ctx.restore();
  }

  /* ---------- Menu ---------- */
  function renderMenu() {
    const wrap = $('worlds');
    const next = nextLevelId();
    let total = 0;
    Object.values(progress.stars).forEach(v => { total += v; });
    $('totalStars').textContent = `⭐ ${total} / ${M.TOTAL * 3}`;
    $('continueBtn').textContent = total === 0 ? '▶ Bắt đầu' : `▶ Chơi tiếp màn ${Math.floor(next / M.LEVELS_PER_WORLD) + 1}-${(next % M.LEVELS_PER_WORLD) + 1}`;

    wrap.innerHTML = M.WORLDS.map((w, wi) => {
      const firstId = wi * M.LEVELS_PER_WORLD;
      const locked = !isUnlocked(firstId);
      const levels = Array.from({ length: M.LEVELS_PER_WORLD }, (_, li) => {
        const id = firstId + li;
        const st = progress.stars[id] || 0;
        const stars = [0, 1, 2].map(i => `<span class="${i < st ? '' : 'off'}">⭐</span>`).join('');
        return `<button class="mj-lvl${id === next ? ' mj-lvl--next' : ''}" data-level="${id}" ${isUnlocked(id) ? '' : 'disabled'}>
          ${isUnlocked(id) ? `${wi + 1}-${li + 1}` : '🔒'}
          <span class="mj-lvl__stars">${isUnlocked(id) ? stars : ''}</span>
        </button>`;
      }).join('');
      return `<div class="mj-world${locked ? ' mj-world--locked' : ''}">
        <div><div class="mj-world__name">${w.emoji} ${w.name}</div><div class="mj-world__desc">${w.desc}</div></div>
        <div class="mj-world__levels">${levels}</div>
      </div>`;
    }).join('');
  }

  function showScreen(name) {
    screen = name;
    menuEl.hidden = name !== 'menu';
    menuEl.closest('.mj-page').classList.toggle('is-playing', name !== 'menu');
    stageEl.hidden = name === 'menu';
    pauseScreen.hidden = name !== 'pause';
    doneScreen.hidden = name !== 'done';
    if (name === 'menu') renderMenu();
    if (name !== 'play') Object.assign(input, { left: false, right: false, jump: false, jumpQueued: false });
  }

  function togglePause() {
    if (screen === 'play') showScreen('pause');
    else if (screen === 'pause') showScreen('play');
  }

  /* ---------- Input ---------- */
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  };

  function press(key, down) {
    if (key === 'jump') {
      if (down && !input.jump) input.jumpQueued = true;
      if (!down && input.jump) input.jumpReleased = true;
    }
    input[key] = down;
  }

  window.addEventListener('keydown', e => {
    if (screen === 'menu') return;
    const k = KEYMAP[e.code];
    if (k) {
      e.preventDefault();
      if (screen === 'play') press(k, true);
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); togglePause(); }
    else if (e.code === 'KeyH') useHint();
    else if (e.code === 'KeyR') rewind();
    else if (e.code === 'Enter' && screen === 'done') {
      const next = $('nextBtn');
      if (!next.hidden) next.click();
    }
  });
  window.addEventListener('keyup', e => {
    const k = KEYMAP[e.code];
    if (k) press(k, false);
  });
  window.addEventListener('blur', () => { if (screen === 'play') showScreen('pause'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') showScreen('pause'); });

  document.querySelectorAll('.mj-touch__btn').forEach(btn => {
    const k = btn.dataset.key;
    const down = e => {
      e.preventDefault();
      Sfx.unlock();
      btn.setPointerCapture?.(e.pointerId);
      btn.classList.add('active');
      if (screen === 'play') press(k, true);
    };
    const up = e => {
      e.preventDefault();
      btn.classList.remove('active');
      press(k, false);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
  });

  $('worlds').addEventListener('click', e => {
    const b = e.target.closest('[data-level]');
    if (!b || b.disabled) return;
    Sfx.unlock();
    startLevel(Number(b.dataset.level));
  });
  $('continueBtn').addEventListener('click', () => { Sfx.unlock(); startLevel(nextLevelId()); });
  $('resetProgressBtn').addEventListener('click', () => {
    if (!confirm('Xóa toàn bộ sao và tiến trình?')) return;
    progress = { stars: {}, best: {} };
    saveProgress();
    renderMenu();
  });
  hintBtn.addEventListener('click', useHint);
  $('rewindBtn').addEventListener('click', rewind);
  $('pauseBtn').addEventListener('click', togglePause);
  soundBtn.addEventListener('click', () => {
    const muted = Sfx.toggle();
    soundBtn.textContent = muted ? '🔇' : '🔊';
  });
  soundBtn.textContent = Sfx.isMuted() ? '🔇' : '🔊';

  stageEl.addEventListener('click', e => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'resume') showScreen('play');
    else if (act === 'restart') startLevel(S.id);
    else if (act === 'menu') showScreen('menu');
    else if (act === 'next') startLevel(Math.min(M.TOTAL - 1, S.id + 1));
  });

  /* ---------- Rotate hint (portrait touch only, see CSS) ---------- */
  const rotateHint = $('rotateHint');
  try { rotateHint.hidden = localStorage.getItem(ROTATE_HINT_KEY) === '1'; } catch (e) { rotateHint.hidden = false; }
  function dismissRotateHint() {
    if (rotateHint.hidden) return;
    rotateHint.hidden = true;
    try { localStorage.setItem(ROTATE_HINT_KEY, '1'); } catch (e) { /* private mode */ }
    resize();
  }
  $('rotateHintClose').addEventListener('click', dismissRotateHint);
  // Once the player has rotated mid-game the hint has done its job.
  window.matchMedia('(orientation: landscape)').addEventListener?.('change', e => {
    if (e.matches && coarsePointer.matches && screen !== 'menu') dismissRotateHint();
  });

  /* ---------- Loop & sizing ---------- */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    scale = Math.min(canvas.height / VIEW_H, canvas.width / MIN_VIEW_W);
    viewW = canvas.width / scale;
    skyH = canvas.height / scale - VIEW_H;
  }
  window.addEventListener('resize', resize);

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === 'play') {
      acc += dt;
      while (acc >= STEP) { update(STEP); acc -= STEP; }
    } else {
      acc = 0;
    }
    if (screen !== 'menu' && lvl) render();
    requestAnimationFrame(frame);
  }

  showScreen('menu');
  requestAnimationFrame(frame);

  // Test hook (used by automated checks; harmless for players).
  window.__mathJump = {
    start: startLevel,
    state: () => ({ screen, S, player, lvl }),
  };
})();
