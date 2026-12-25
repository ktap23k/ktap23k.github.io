/* =========================================================
   REGEX LAB — GIAO DIỆN
   Trang chính, màn chơi (ô gõ + hai cột chuỗi tô sáng trực tiếp), sổ tay,
   lưu tiến độ. Luật chấm nằm trong engine.js; file này chỉ lo hiển thị.

   An toàn khi gõ:
     - compile() trong engine bắt mọi lỗi cú pháp → chỉ hiện một dòng nhắc nhẹ.
     - Biểu thức được chấm trong Web Worker (worker.js). Quá LIMIT_MS mà chưa
       xong (quay lui thảm hoạ) thì worker bị terminate() và tạo lại; trang
       vẫn gõ được bình thường.
     - Nếu trình duyệt không tạo được Worker (mở bằng file://, bị chặn…) thì
       chấm ngay trên luồng chính; khi đó chỉ còn lớp bảo vệ của engine:
       biểu thức ≤ 80 ký tự, chuỗi thử ≤ 40 ký tự.
   ========================================================= */
(function () {
  'use strict';

  const E = window.RegexEngine;
  const { CHAPTERS, LEVELS } = window.RegexLevels;
  const NOTES = window.RegexNotes;
  const Sfx = window.RegexSfx;

  const KEY = 'regexlab_v1';
  const LIMIT_MS = 400;
  const KEYS = ['.', '[', ']', '^', '-', '*', '+', '?', '{', '}', '(', ')', '|', '$', '\\', '\\d', '\\w', '\\s', '\\b', '=', '!', '<'];
  const MODES = {
    part: ['Khớp một phần', 'Chỉ cần biểu thức khớp ở đâu đó trong chuỗi.'],
    full: ['Khớp trọn chuỗi', 'Biểu thức phải khớp cả chuỗi, từ ký tự đầu tới ký tự cuối.'],
    exact: ['Bắt đúng đoạn', 'Các đoạn khớp phải trùng khít phần gạch chân; chuỗi cột phải không được khớp chỗ nào.'],
  };
  const NOTE_PARTS = [['body', 'Định nghĩa'], ['syntax', 'Cú pháp'], ['example', 'Ví dụ'], ['use', 'Ứng dụng'], ['pitfall', 'Bẫy thường gặp']];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const $ = id => document.getElementById(id);

  /* ---------- DOM helpers ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    kids.forEach(k => k != null && el.append(k));
    return el;
  }
  /** Văn bản có đoạn `mã` → các nút văn bản xen <code>. */
  function fmt(str) {
    const frag = document.createDocumentFragment();
    String(str).split('`').forEach((part, i) => {
      if (!part) return;
      frag.append(i % 2 ? h('code', { text: part }) : part);
    });
    return frag;
  }

  /* ---------- Lưu tiến độ ---------- */
  let save = { stars: {} };
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.stars && typeof j.stars === 'object') save = j;
  } catch (e) { /* dữ liệu hỏng hoặc storage bị chặn: coi như chưa chơi */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const starsOf = lv => Math.max(0, Math.min(3, save.stars[lv.id] | 0));
  const isUnlocked = lv => lv.index === 0 || starsOf(LEVELS[lv.index - 1]) > 0;
  const nextLevel = () => LEVELS.find(lv => !starsOf(lv)) || null;

  /* =========================================================
     BỘ CHẤM — Web Worker có hẹn giờ, dự phòng bằng luồng chính
     ========================================================= */
  const Runner = (function () {
    let worker = null;
    let ready = false;
    let syncOnly = false;
    let busy = null;      // yêu cầu đang nằm trong worker
    let pending = null;   // yêu cầu mới nhất còn chờ (chỉ giữ một)
    let timer = null;
    let seq = 0;

    function spawn() {
      ready = false;
      try {
        worker = new Worker('worker.js');
      } catch (e) {
        worker = null;
        syncOnly = true;
        return;
      }
      worker.onmessage = onMessage;
      worker.onerror = e => {           // không tải được worker.js / engine.js
        if (e && e.preventDefault) e.preventDefault();
        kill();
        syncOnly = true;
        const b = busy;
        busy = null;
        clearTimeout(timer);
        if (b && !pending) pending = b;
        pump();
      };
    }
    function kill() {
      if (worker) { worker.onmessage = worker.onerror = null; worker.terminate(); }
      worker = null;
      ready = false;
    }
    function onMessage(e) {
      const d = e.data || {};
      if (d.ready) { ready = true; return; }
      if (!busy || d.seq !== busy.seq) return;
      clearTimeout(timer);
      const b = busy;
      busy = null;
      b.done(d.res);
      pump();
    }
    function onTimeout() {
      const b = busy;
      busy = null;
      kill();
      spawn();
      if (b) b.done({ ok: false, empty: false, slow: true, error: 'Biểu thức này quay lui quá nhiều nên đã bị dừng. Thử bỏ bớt lượng từ lồng nhau như (a+)+.', pos: [], neg: [], passed: 0, total: 0, solved: false });
      pump();
    }
    function pump() {
      if (!pending || busy) return;
      const p = pending;
      pending = null;
      if (syncOnly || !worker || !ready) {   // worker chưa sẵn sàng: chấm tại chỗ
        p.done(E.evaluate(p.level, p.src));
        return;
      }
      busy = p;
      timer = setTimeout(onTimeout, LIMIT_MS);
      worker.postMessage({ seq: p.seq, id: p.level.id, src: p.src });
    }
    spawn();
    return {
      request(level, src, done) { pending = { seq: ++seq, level, src, done }; pump(); },
      cancel() { pending = null; },
      mode: () => (syncOnly || !worker ? 'sync' : 'worker'),
    };
  })();

  /* ---------- Điều hướng ---------- */
  const screens = { home: $('home'), play: $('play'), book: $('book') };
  let winTimer = null;
  function show(name) {
    for (const k in screens) screens[k].hidden = k !== name;
    $('result').hidden = true;
    window.scrollTo(0, 0);
  }
  function route() {
    const [name, arg] = location.hash.replace(/^#/, '').split('/');
    clearTimeout(winTimer);
    Runner.cancel();
    if (name === 'play') {
      const lv = LEVELS.find(l => l.id === arg);
      if (lv && isUnlocked(lv)) { show('play'); startLevel(lv); return; }
      location.replace('#');
      return;
    }
    document.title = (name === 'book' ? 'Sổ tay — ' : '') + 'Regex Lab — Ktap Arcade';
    if (name === 'book') { show('book'); renderBook(arg); return; }
    show('home');
    renderHome();
  }
  const go = hash => {
    const bare = x => x.replace(/^#/, '');
    if (bare(location.hash) === bare(hash)) route(); else location.hash = hash;
  };

  /* =========================================================
     TRANG CHÍNH
     ========================================================= */
  const starRow = n => {
    const el = h('span', { class: 'rx-lv__stars', 'aria-label': n + ' trên 3 sao' });
    for (let i = 0; i < 3; i++) el.append(i < n ? h('i', { text: '★' }) : '☆');
    return el;
  };

  function renderHome() {
    const solved = LEVELS.filter(starsOf).length;
    const total = LEVELS.reduce((s, lv) => s + starsOf(lv), 0);
    $('statSolved').textContent = `${solved} / ${LEVELS.length}`;
    $('statStars').textContent = `${total} / ${LEVELS.length * 3}`;
    $('statNotes').textContent = `${solved} / ${LEVELS.length}`;

    const next = nextLevel();
    const cb = $('continueBtn');
    cb.textContent = !solved ? 'Bắt đầu' : next ? `Tiếp tục · màn ${next.id}` : 'Chơi lại từ đầu';
    cb.onclick = () => go('#play/' + (next || LEVELS[0]).id);

    const box = $('chapters');
    box.textContent = '';
    for (const ch of CHAPTERS) {
      const lvs = LEVELS.filter(l => l.ch === ch.n);
      const got = lvs.filter(starsOf).length;
      const tokens = h('ul', { class: 'rx-ch__tokens', 'aria-label': 'Ký hiệu trong chương' });
      ch.tokens.forEach(t => tokens.append(h('li', { text: t })));
      const list = h('ol', { class: 'rx-levels' });
      for (const lv of lvs) {
        const open = isUnlocked(lv);
        const b = h('button', { class: 'rx-lv' + (next && lv.id === next.id ? ' rx-lv--next' : ''), type: 'button' },
          h('span', { class: 'rx-lv__id', text: lv.id }),
          h('span', { class: 'rx-lv__title', text: lv.title }),
          open ? starRow(starsOf(lv)) : h('span', { class: 'rx-lv__stars rx-lv__lock', text: 'chưa mở' }));
        if (open) b.addEventListener('click', () => go('#play/' + lv.id));
        else { b.disabled = true; b.setAttribute('aria-label', `Màn ${lv.id} — chưa mở, hãy giải màn trước`); }
        list.append(h('li', {}, b));
      }
      box.append(h('section', { class: 'rx-ch' },
        h('header', { class: 'rx-ch__head' },
          h('span', { class: 'rx-ch__roman', text: ch.roman, 'aria-hidden': 'true' }),
          h('div', {}, h('h2', { text: ch.title }), h('p', { text: ch.sub })),
          h('span', { class: 'rx-ch__prog', text: `${got}/${lvs.length}` })),
        tokens,
        list));
    }
  }

  let resetArmed = null;
  $('resetProgressBtn').addEventListener('click', e => {
    const b = e.currentTarget;
    if (!resetArmed) {
      b.textContent = 'Bấm lần nữa để xoá hết';
      resetArmed = setTimeout(() => { resetArmed = null; b.textContent = 'Xóa tiến trình'; }, 3500);
      return;
    }
    clearTimeout(resetArmed);
    resetArmed = null;
    b.textContent = 'Xóa tiến trình';
    save = { stars: {} };
    try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
    renderHome();
  });

  /* =========================================================
     SỔ TAY
     ========================================================= */
  function noteCard(lv, withLink) {
    const n = NOTES[lv.id];
    const art = h('article', { class: 'rx-note', id: 'note-' + lv.id },
      h('p', { class: 'rx-note__id', text: `Trang ${lv.index + 1} · màn ${lv.id}` }),
      h('h3', { class: 'rx-note__title', text: n.title }));
    const dl = h('dl', { class: 'rx-note__parts' });
    for (const [key, label] of NOTE_PARTS) {
      const dd = key === 'syntax' ? h('dd', {}, h('pre', { class: 'rx-note__syntax', text: n[key] })) : h('dd', {}, fmt(n[key]));
      dl.append(h('div', { class: 'rx-note__part rx-note__part--' + key }, h('dt', { text: label }), dd));
    }
    art.append(dl);
    if (withLink) art.append(h('a', { class: 'rx-note__link', href: '#play/' + lv.id, text: 'Chơi lại màn này →' }));
    return art;
  }

  function renderBook(focusId) {
    const body = $('bookBody');
    body.textContent = '';
    for (const ch of CHAPTERS) {
      const sec = h('section', { class: 'rx-book__ch' },
        h('h2', { class: 'rx-book__chtitle' }, h('span', { text: ch.roman, 'aria-hidden': 'true' }), ch.title));
      for (const lv of LEVELS.filter(l => l.ch === ch.n)) {
        if (starsOf(lv)) sec.append(noteCard(lv, true));
        else sec.append(h('div', { class: 'rx-note rx-note--locked' },
          h('p', { class: 'rx-note__id', text: `Trang ${lv.index + 1} · màn ${lv.id}` }),
          h('p', { class: 'rx-note__lockmsg', text: 'Chưa mở — giải màn này để đọc trang ghi chú.' })));
      }
      body.append(sec);
    }
    const target = focusId && $('note-' + focusId);
    if (target) target.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }

  /* =========================================================
     MÀN CHƠI
     ========================================================= */
  const input = $('regex');
  let level = null;
  let run = { src: '', hintUsed: false, hints: 0 };
  let last = null;        // kết quả chấm ứng với đúng nội dung ô gõ hiện tại
  let done = false;
  let wantSubmit = false; // người chơi đã nhấn Enter trước khi kết quả chấm kịp về
  let prevPassed = 0;
  let wasSolved = false;
  let rows = { pos: [], neg: [] };

  function startLevel(lv) {
    level = lv;
    run = { src: '', hintUsed: false, hints: 0 };
    last = null;
    done = false;
    wantSubmit = false;
    prevPassed = 0;
    wasSolved = false;
    document.title = `${lv.id} ${lv.title} — Regex Lab`;
    $('lvId').textContent = lv.id;
    $('lvTitle').textContent = lv.title;
    $('lvBrief').textContent = lv.brief;
    $('lvMode').textContent = MODES[lv.mode][0];
    $('lvModeText').textContent = MODES[lv.mode][1];
    screens.play.dataset.mode = lv.mode;
    screens.play.classList.remove('rx-play--won');
    input.value = '';
    input.readOnly = false;
    const hints = $('hints');
    hints.textContent = '';
    hints.hidden = true;
    $('hintBtn').disabled = false;
    buildRows();
    render(null);
    syncSound();
    if (!coarse) input.focus({ preventScroll: true });
  }

  function buildRows() {
    rows = { pos: [], neg: [] };
    for (const side of ['pos', 'neg']) {
      const ol = $(side + 'Rows');
      ol.textContent = '';
      level[side].forEach(raw => {
        const parsed = E.parseMarked(raw);
        const str = h('code', { class: 'rx-row__str' });
        const mark = h('span', { class: 'rx-row__mark', 'aria-hidden': 'true', text: '·' });
        const sr = h('span', { class: 'rx-sr' });
        const li = h('li', { class: 'rx-row' }, str, mark, sr);
        ol.append(li);
        rows[side].push({ li, str, mark, sr, text: parsed.text, want: parsed.want });
      });
    }
  }

  /** Vẽ một chuỗi: tô các đoạn khớp, gạch chân phần cần bắt, hiện dấu cách khó thấy. */
  function paint(row, ranges, partial) {
    const { text, want, str } = row;
    str.textContent = '';
    const cuts = new Set([0, text.length]);
    ranges.concat(want).forEach(([a, b]) => { cuts.add(a); cuts.add(b); });
    const pts = [...cuts].sort((a, b) => a - b);
    const inside = (list, a, b) => list.find(r => r[0] <= a && b <= r[1]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const m = inside(ranges, a, b);
      const w = inside(want, a, b);
      const frag = document.createDocumentFragment();
      let buf = '';
      for (let k = a; k < b; k++) {
        const ch = text[k];
        const odd = ch === ' ' && (k === 0 || k === text.length - 1 || text[k - 1] === ' ' || text[k + 1] === ' ');
        if (!odd) { buf += ch; continue; }
        if (buf) { frag.append(buf); buf = ''; }
        frag.append(h('span', { class: 'rx-sp', text: '·' }));
      }
      if (buf) frag.append(buf);
      if (!m && !w) { str.append(frag); continue; }
      let cls = '';
      if (m) cls += 'rx-m' + (partial ? ' rx-m--part' : '') + (m[0] === a ? ' rx-m--s' : '') + (m[1] === b ? ' rx-m--e' : '');
      if (w) cls += (cls ? ' ' : '') + 'rx-w';
      str.append(h(m ? 'mark' : 'span', { class: cls }, frag));
    }
  }

  function setRow(row, state, label) {
    row.li.dataset.state = state;
    row.mark.textContent = state === 'ok' ? '✓' : state === 'bad' ? '✗' : '·';
    row.sr.textContent = label;
  }

  /** Cập nhật toàn bộ màn chơi theo một kết quả chấm (null = ô gõ đang trống). */
  function render(res) {
    const src = input.value;
    const len = $('len');
    len.textContent = '';
    len.append(h('b', { text: String(src.length) }), ` / chuẩn ${level.par}`);
    len.classList.toggle('rx-len--over', src.length > level.par);

    const status = $('status');
    const live = res && res.ok;
    let state = 'idle';
    if (!res || res.empty) {
      status.textContent = 'Gõ biểu thức — các chuỗi sẽ sáng lên ngay khi khớp.';
    } else if (!res.ok) {
      state = res.slow ? 'slow' : 'draft';
      status.textContent = (res.slow ? '' : 'Chưa hoàn chỉnh · ') + res.error;
    } else if (res.solved) {
      state = 'solved';
      status.textContent = done ? 'Đã nộp.' : 'Mọi chuỗi đều đạt — nhấn Enter để nộp.';
    } else {
      state = 'live';
      status.textContent = `Đạt ${res.passed} / ${res.total} chuỗi.`;
    }
    $('editor').dataset.state = state;
    $('submitBtn').disabled = !(live && res.solved) || done;

    let okPos = 0, okNeg = 0;
    for (const side of ['pos', 'neg']) {
      rows[side].forEach((row, i) => {
        const r = live ? res[side][i] : null;
        paint(row, r ? r.ranges : [], !!(r && r.partial));
        if (!r) { setRow(row, 'idle', ''); return; }
        if (side === 'pos') {
          setRow(row, r.ok ? 'ok' : 'bad', r.ok ? ' — đạt' : r.partial ? ' — mới khớp một phần' : ' — chưa khớp');
          okPos += r.ok ? 1 : 0;
        } else {
          setRow(row, r.ok ? 'ok' : 'bad', r.ok ? ' — đạt, không bị khớp' : ' — bị khớp nhầm');
          okNeg += r.ok ? 1 : 0;
        }
      });
    }
    $('posCount').textContent = live ? `${okPos}/${level.pos.length}` : `${level.pos.length} chuỗi`;
    $('negCount').textContent = live ? `${okNeg}/${level.neg.length}` : `${level.neg.length} chuỗi`;

    // Âm thanh: chỉ kêu khi tiến bộ, không kêu mỗi phím
    if (!done && live) {
      if (res.solved && !wasSolved) Sfx.ready();
      else if (res.passed > prevPassed && !res.solved) Sfx.pass(res.passed);
    }
    prevPassed = live ? res.passed : 0;
    wasSolved = !!(live && res.solved);
  }

  function onInput() {
    if (done) return;
    const src = input.value;
    run.src = src;
    last = null;
    wantSubmit = false;
    if (!src) { Runner.cancel(); render(null); return; }
    const lv = level;
    Runner.request(lv, src, res => {
      if (done || level !== lv || input.value !== src) return;   // kết quả đã cũ
      last = { src, res };
      render(res);
      if (wantSubmit) submit();
    });
  }
  input.addEventListener('input', onInput);

  /* ---------- Bàn phím ký hiệu ---------- */
  (function buildKeys() {
    const box = $('keys');
    for (const k of KEYS) box.append(h('button', { class: 'rx-key', type: 'button', 'data-ins': k, text: k, 'aria-label': 'Chèn ' + k, tabindex: '-1' }));
    box.addEventListener('pointerdown', e => { if (e.target.closest('.rx-key')) e.preventDefault(); }); // giữ con trỏ trong ô gõ
    box.addEventListener('click', e => {
      const b = e.target.closest('.rx-key');
      if (!b || done) return;
      const ins = b.dataset.ins;
      const a = input.selectionStart == null ? input.value.length : input.selectionStart;
      const z = input.selectionEnd == null ? a : input.selectionEnd;
      if (input.value.length - (z - a) + ins.length > E.MAX_LEN) return;
      input.setRangeText(ins, a, z, 'end');
      if (!coarse || document.activeElement === input) input.focus({ preventScroll: true });
      Sfx.key();
      onInput();
    });
  })();

  /* ---------- Nộp bài ---------- */
  function submit() {
    if (done || !level) return;
    const src = input.value;
    if (!src) { toast('Hãy gõ một biểu thức trước đã.'); return; }
    if (!last || last.src !== src) { wantSubmit = true; return; }   // chờ kết quả chấm về
    wantSubmit = false;
    if (!last.res.solved) {
      Sfx.wrong();
      const r = last.res;
      toast(r.ok ? `Chưa đạt: còn ${r.total - r.passed} chuỗi sai.` : 'Biểu thức chưa hợp lệ.');
      if (!reduced) {
        const ed = $('editor');
        ed.classList.remove('rx-editor--shake');
        void ed.offsetWidth;
        ed.classList.add('rx-editor--shake');
      }
      return;
    }
    done = true;
    run.src = src;
    // Lưu ngay: người chơi có thể rời màn trước khi bảng kết quả kịp hiện
    const total = E.stars(level, run).total;
    if (total > starsOf(level)) { save.stars[level.id] = total; persist(); }
    input.readOnly = true;
    $('hintBtn').disabled = true;
    screens.play.classList.add('rx-play--won');
    render(last.res);
    Sfx.win();
    winTimer = setTimeout(showResult, reduced ? 150 : 700);
  }
  $('editor').addEventListener('submit', e => { e.preventDefault(); submit(); });
  // Nút Nộp bị disabled khi chưa đạt nên form không tự submit bằng Enter — bắt phím trực tiếp.
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    submit();
  });

  /* ---------- Gợi ý, làm lại, âm thanh ---------- */
  function hint() {
    if (done || !level) return;
    const list = $('hints');
    const n = level.hints.length;
    if (run.hints > n) { toast('Đã mở hết gợi ý và lời giải mẫu.'); return; }
    run.hintUsed = true;
    let li;
    if (run.hints < n) {
      li = h('li', { class: 'rx-hint' }, h('b', { text: `Gợi ý ${run.hints + 1}/${n}` }), ' ', fmt(level.hints[run.hints]));
    } else {
      li = h('li', { class: 'rx-hint rx-hint--answer' }, h('b', { text: 'Lời giải mẫu' }), ' ', h('code', { text: level.solution }));
      $('hintBtn').disabled = true;
    }
    run.hints++;
    list.hidden = false;
    list.append(li);
    Sfx.hint();
    if (run.hints === 1) toast('Đã dùng gợi ý — màn này tối đa 2 sao.');
  }
  function restart() {
    if (!level) return;
    if (done) { startLevel(level); return; }
    input.value = '';
    onInput();
    input.focus({ preventScroll: true });
  }
  function syncSound() {
    const b = $('soundBtn');
    b.setAttribute('aria-pressed', String(Sfx.isMuted()));
    b.title = Sfx.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh';
  }
  $('hintBtn').addEventListener('click', hint);
  $('resetBtn').addEventListener('click', restart);
  $('soundBtn').addEventListener('click', () => { Sfx.toggle(); syncSound(); });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (!screens.home.hidden) return;
    e.preventDefault();
    go('#');
  });

  /* ---------- Bảng kết quả ---------- */
  function showResult() {
    const res = E.stars(level, run);
    const next = LEVELS[level.index + 1];

    $('resEyebrow').textContent = `Màn ${level.id} · ${level.title}`;
    $('resTitle').textContent = next ? 'Khớp trọn vẹn' : 'Hoàn thành bản thảo';
    const stars = $('resStars');
    stars.textContent = '';
    stars.setAttribute('aria-label', `${res.total} trên 3 sao`);
    let lit = 0;
    for (let i = 0; i < 3; i++) {
      const on = i < res.total;
      const s = h('i', { text: on ? '★' : '☆' });
      if (on) {
        s.className = 'on';
        s.style.animationDelay = lit * 0.16 + 's';
        const k = lit++;
        if (!reduced) setTimeout(() => Sfx.star(k), 120 + k * 160);
      }
      stars.append(s);
    }
    const labels = [
      'Mọi chuỗi đều đạt',
      'Không dùng gợi ý',
      `Gọn: ${run.src.length} ký tự (chuẩn ≤ ${level.par})`,
    ];
    const checks = $('resChecks');
    checks.textContent = '';
    labels.forEach((t, i) => checks.append(h('li', { class: res.checks[i] ? 'on' : '', text: t })));

    $('resYours').textContent = run.src;
    $('resRef').textContent = level.solution;

    const note = $('resNote');
    note.textContent = '';
    note.append(...noteCard(level, false).childNodes);

    const nb = $('nextBtn');
    nb.textContent = next ? 'Màn tiếp →' : 'Xem sổ tay';
    nb.onclick = () => go(next ? '#play/' + next.id : '#book');
    clearTimeout(toastTimer);
    $('toast').classList.remove('rx-toast--on');
    const box = $('result');
    box.hidden = false;
    box.scrollTop = 0;
    nb.focus({ preventScroll: true });
  }
  $('replayBtn').addEventListener('click', () => { $('result').hidden = true; startLevel(level); });

  /* ---------- Thông báo nhỏ ---------- */
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('rx-toast--on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('rx-toast--on'), ms);
  }

  /* ---------- Khởi động ---------- */
  syncSound();
  window.addEventListener('hashchange', route);
  route();
})();
