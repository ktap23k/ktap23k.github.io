/* =========================================================
   LOGIC LAB — GIAO DIỆN
   Vẽ sơ đồ SVG, kéo thả cổng, bảng chân trị, sổ tay, lưu tiến độ.
   Luật chơi nằm trong engine.js; file này chỉ lo hiển thị và thao tác.
   ========================================================= */
(function () {
  'use strict';

  const E = window.LogicEngine;
  const { CHAPTERS, LEVELS } = window.LogicLevels;
  const NOTES = window.LogicNotes;
  const Sfx = window.LogicSfx;

  const ORDER = ['BUF', 'NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
  const KEY = 'logiclab_v1';
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);

  /* ---------- DOM helpers ---------- */
  function svg(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    kids.forEach(k => k && el.appendChild(k));
    return el;
  }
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
  const svgText = (cls, x, y, str, extra) => {
    const t = svg('text', Object.assign({ class: cls, x, y }, extra));
    t.textContent = str;
    return t;
  };

  /* ---------- Lưu tiến độ ---------- */
  let save = { stars: {} };
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.stars && typeof j.stars === 'object') save = j;
  } catch (e) { /* dữ liệu hỏng hoặc storage bị chặn: coi như chưa chơi */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const starsOf = lv => save.stars[lv.id] || 0;
  const isUnlocked = lv => lv.index === 0 || starsOf(LEVELS[lv.index - 1]) > 0;
  const nextLevel = () => LEVELS.find(lv => !starsOf(lv)) || null;

  /* ---------- Ký hiệu cổng (chuẩn ANSI) ---------- */
  function gateSymbol(type) {
    const g = svg('g', { class: 'll-sym' });
    const base = type.replace(/^N(AND|OR)$/, '$1').replace('XNOR', 'XOR').replace('NOT', 'BUF');
    const inverted = type !== base;
    if (base === 'BUF') {
      g.append(svg('path', { class: 'll-sym__body', d: 'M-16,-16 L14,0 L-16,16 Z' }));
      if (inverted) g.append(svg('circle', { class: 'll-sym__body', cx: 18.5, cy: 0, r: 4.5 }));
    } else {
      if (base === 'AND') g.append(svg('path', { class: 'll-sym__body', d: 'M-20,-18 H0 A18,18 0 0 1 0,18 H-20 Z' }));
      else g.append(svg('path', { class: 'll-sym__body', d: 'M-22,-18 Q-2,-18 18,0 Q-2,18 -22,18 Q-12,0 -22,-18 Z' }));
      if (base === 'XOR') g.append(svg('path', { class: 'll-sym__line', d: 'M-28,-18 Q-18,0 -28,18' }));
      if (inverted) g.append(svg('circle', { class: 'll-sym__body', cx: 22.5, cy: 0, r: 4.5 }));
    }
    return g;
  }
  /** Ký hiệu đứng riêng (khay, bảng ký hiệu, bóng kéo), có vẽ thêm chân. */
  function gateIcon(type) {
    const two = E.GATES[type].arity === 2;
    const root = svg('svg', { viewBox: '-36 -24 72 48', 'aria-hidden': 'true' });
    const leads = two ? ['M-34,-11 H-14', 'M-34,11 H-14'] : ['M-34,0 H-14'];
    leads.push('M12,0 H34');
    leads.forEach(d => root.append(svg('path', { class: 'll-sym__line', d })));
    root.append(gateSymbol(type));
    return root;
  }

  /* =========================================================
     ĐIỀU HƯỚNG (theo hash để nút Back của trình duyệt hoạt động)
     ========================================================= */
  const screens = { home: $('home'), play: $('play'), book: $('book') };
  function show(name) {
    for (const k in screens) screens[k].hidden = k !== name;
    $('result').hidden = true;
    window.scrollTo(0, 0);
  }
  function route() {
    const [name, arg] = location.hash.replace(/^#/, '').split('/');
    cancelDrag();
    clearTimeout(sweepTimer);
    if (name === 'play') {
      const lv = LEVELS.find(l => l.id === arg);
      if (lv && isUnlocked(lv)) { show('play'); startLevel(lv); return; }
      location.replace('#');
      return;
    }
    document.title = (name === 'book' ? 'Sổ tay — ' : '') + 'Logic Lab — Ktap Arcade';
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
    const el = h('span', { class: 'll-lv__stars', 'aria-label': n + ' trên 3 sao' });
    for (let i = 0; i < 3; i++) el.append(i < n ? h('i', { text: '★' }) : '☆');
    return el;
  };

  function renderLegend() {
    const ul = $('legend');
    ORDER.forEach(type => {
      const li = h('li', null);
      li.append(gateIcon(type), h('b', { text: type }), h('span', { text: E.GATES[type].expr }));
      ul.append(li);
    });
  }

  function renderHome() {
    const solved = LEVELS.filter(lv => starsOf(lv)).length;
    const total = LEVELS.reduce((s, lv) => s + starsOf(lv), 0);
    $('statSolved').textContent = `${solved} / ${LEVELS.length}`;
    $('statStars').textContent = `${total} / ${LEVELS.length * 3}`;
    $('statNotes').textContent = `${solved} / ${LEVELS.length}`;

    const next = nextLevel();
    const btn = $('continueBtn');
    btn.textContent = !solved ? 'Bắt đầu' : next ? `Chơi tiếp · ${next.id}` : 'Chơi lại từ đầu';
    btn.onclick = () => go('#play/' + (next || LEVELS[0]).id);

    const wrap = $('chapters');
    wrap.textContent = '';
    CHAPTERS.forEach(ch => {
      const lvs = LEVELS.filter(lv => lv.chapter === ch.id);
      const done = lvs.filter(lv => starsOf(lv)).length;
      const list = h('ol', { class: 'll-levels' });
      lvs.forEach(lv => {
        const open = isUnlocked(lv);
        const b = h('button', { class: 'll-lv' + (next && lv.id === next.id ? ' ll-lv--next' : ''), type: 'button' },
          h('span', { class: 'll-lv__id', text: lv.id + (open ? '' : ' · khoá') }),
          h('span', { class: 'll-lv__title', text: lv.title }),
          starRow(starsOf(lv)));
        if (!open) { b.disabled = true; b.title = 'Giải màn trước để mở'; }
        b.addEventListener('click', () => go('#play/' + lv.id));
        list.append(h('li', null, b));
      });
      wrap.append(h('section', { class: 'll-ch' },
        h('div', { class: 'll-ch__head' },
          h('span', { class: 'll-ch__roman', text: ch.roman }),
          h('div', null, h('h2', { text: ch.title }), h('p', { text: ch.desc })),
          h('span', { class: 'll-ch__prog', text: `${done} / ${lvs.length}` })),
        list));
    });
  }

  $('resetProgressBtn').addEventListener('click', e => {
    const btn = e.currentTarget;
    if (btn.dataset.sure) {
      save = { stars: {} };
      persist();
      delete btn.dataset.sure;
      btn.textContent = 'Xóa tiến trình';
      renderHome();
      return;
    }
    btn.dataset.sure = '1';
    btn.textContent = 'Bấm lần nữa để xóa hết';
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = 'Xóa tiến trình'; }, 3500);
  });

  /* =========================================================
     SỔ TAY
     ========================================================= */
  function noteCard(lv, withLink) {
    const n = NOTES[lv.id];
    const card = h('article', { class: 'll-note', id: 'note-' + lv.id },
      h('span', { class: 'll-note__id', text: 'Trang ' + lv.id }),
      h('h3', { text: n.title }),
      h('p', { text: n.body }),
      h('p', { class: 'll-note__formula', text: n.formula }),
      h('p', { class: 'll-note__use' }, h('b', { text: 'Ứng dụng' }), n.use));
    if (withLink) card.append(h('a', { class: 'll-note__play', href: '#play/' + lv.id, text: 'Chơi lại màn ' + lv.id + ' →' }));
    return card;
  }

  function renderBook(focusId) {
    const body = $('bookBody');
    body.textContent = '';
    CHAPTERS.forEach(ch => {
      const grid = h('div', { class: 'll-book__grid' });
      LEVELS.filter(lv => lv.chapter === ch.id).forEach(lv => {
        if (starsOf(lv)) grid.append(noteCard(lv, true));
        else grid.append(h('article', { class: 'll-note ll-note--locked' },
          h('span', { class: 'll-note__id', text: 'Trang ' + lv.id }),
          h('h3', { text: 'Chưa mở' }),
          h('p', { text: `Giải màn ${lv.id} — "${lv.title}" để mở trang này.` })));
      });
      const title = h('h2', null, h('i', { text: ch.roman }), ch.title);
      body.append(h('section', { class: 'll-book__ch' }, title, grid));
    });
    const target = focusId && $('note-' + focusId);
    if (target) {
      target.scrollIntoView({ block: 'center' });
      target.classList.add('ll-note--flash');
    }
  }

  /* =========================================================
     MÀN CHƠI
     ========================================================= */
  let level = null;
  let L = null;            // kết quả đi dây
  let placement = {};      // slotId → loại cổng
  let locked = new Set();  // ô do gợi ý đặt, không gỡ được
  let run = { moves: 0, hints: 0 };
  let inputs = {};
  let selected = null;     // loại cổng đang cầm (chọn bằng chạm / bàn phím)
  let done = false;
  let netEls = {};         // id nguồn → các phần tử SVG đổi màu theo tín hiệu
  let nodeEls = {};
  let lastGot = [];
  let sweepTimer = null;

  const board = $('board');

  function startLevel(lv) {
    clearTimeout(sweepTimer);
    level = lv;
    L = E.layout(lv);
    placement = {};
    locked = new Set();
    run = { moves: 0, hints: 0 };
    inputs = {};
    lv.inputs.forEach(i => { inputs[i.id] = 0; });
    selected = null;
    done = false;
    lastGot = [];

    const ch = CHAPTERS.find(c => c.id === lv.chapter);
    $('lvId').textContent = `${ch.roman} · ${lv.id}`;
    $('lvTitle').textContent = lv.title;
    $('lvGoal').textContent = lv.goal;
    $('lvBrief').textContent = lv.brief;
    $('boardCap').textContent = `Hình ${lv.id.replace('-', '.')} — ${lv.title}`;
    $('stamp').classList.remove('ll-stamp--on');
    document.title = `${lv.id} ${lv.title} — Logic Lab`;

    buildBoard();
    buildTable();
    buildTray();
    update();
    setInfo();
    if (lv.index === 0) toast('Chọn một cổng trong khay rồi bấm vào ô nét đứt — hoặc kéo thả.', 5200);
  }

  /* ---------- Vẽ sơ đồ ---------- */
  function wirePath(pts) {
    const R = 7;
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(nx - x, ny - y);
      const r = Math.min(R, l1 / 2, l2 / 2);
      d += ` L${x - (x - px) / l1 * r},${y - (y - py) / l1 * r} Q${x},${y} ${x + (nx - x) / l2 * r},${y + (ny - y) / l2 * r}`;
    }
    const last = pts[pts.length - 1];
    return d + ` L${last[0]},${last[1]}`;
  }

  function buildBoard() {
    board.textContent = '';
    netEls = {};
    nodeEls = {};
    const b = L.box;
    const w = b.maxX - b.minX, ht = b.maxY - b.minY;
    board.setAttribute('viewBox', `${b.minX} ${b.minY} ${w} ${ht}`);
    board.style.width = '100%';
    board.style.minWidth = Math.round(w * 0.44) + 'px'; // nhỏ hơn mức này mới cuộn ngang
    board.style.maxWidth = Math.round(w * 1.3) + 'px';
    const track = (id, el) => { (netEls[id] = netEls[id] || []).push(el); return el; };

    const gW = svg('g', null), gF = svg('g', null), gD = svg('g', null), gV = svg('g', null), gN = svg('g', null);
    L.wires.forEach(wr => {
      const d = wirePath(wr.pts);
      gW.append(track(wr.from, svg('path', { class: 'll-wire', d })));
      gF.append(track(wr.from, svg('path', { class: 'll-flow', d })));
    });
    L.dots.forEach(p => gD.append(track(p.from, svg('circle', { class: 'll-dot', cx: p.x, cy: p.y, r: 4 }))));
    L.labels.forEach(p => gV.append(track(p.from, svgText('ll-val', p.x, p.y, '0'))));

    Object.values(L.nodes).forEach(n => {
      let g;
      const at = `translate(${n.x},${n.y})`;
      if (n.kind === 'in') {
        g = svg('g', { class: 'll-in', transform: at, tabindex: 0, role: 'switch', 'aria-label': 'Công tắc ' + n.label, 'data-in': n.id },
          svg('rect', { class: 'll-in__track', x: -22, y: -13, width: 44, height: 26, rx: 13 }),
          svg('circle', { class: 'll-in__knob', cx: 0, cy: 0, r: 8 }),
          svgText('ll-label', -33, 6, n.label, { 'text-anchor': 'end' }));
      } else if (n.kind === 'out') {
        g = svg('g', { class: 'll-out', transform: at, role: 'img' },
          svg('circle', { class: 'll-out__glow', cx: 0, cy: 0, r: 24 }),
          svg('circle', { class: 'll-out__lamp', cx: 0, cy: 0, r: 13 }),
          svg('path', { class: 'll-out__mark', d: 'M-5.5,-5.5 L5.5,5.5 M-5.5,5.5 L5.5,-5.5' }),
          svgText('ll-label', 21, 6, n.label));
      } else if (n.kind === 'gate') {
        g = svg('g', { transform: at, role: 'img', 'aria-label': 'Cổng ' + n.gate + ' gắn cố định' }, gateSymbol(n.gate));
      } else {
        // Bọc thêm một lớp để hiệu ứng rung không đè lên transform vị trí
        const inner = svg('g', { class: 'll-slot', tabindex: 0, role: 'button', 'data-slot': n.id, 'data-arity': n.arity },
          svg('rect', { class: 'll-slot__box', x: -29, y: -23, width: 58, height: 46, rx: 8 }),
          svgText('ll-slot__q', 0, 0, '?'),
          svg('g', { class: 'll-slot__gate' }));
        g = svg('g', { transform: at }, inner);
        nodeEls[n.id] = inner;
        gN.append(g);
        return;
      }
      nodeEls[n.id] = g;
      gN.append(g);
    });
    board.append(gW, gF, gD, gV, gN);
  }

  /* ---------- Bảng chân trị ---------- */
  function buildTable() {
    const t = $('ttable');
    t.textContent = '';
    const nIn = level.inputs.length, nOut = level.outs.length;
    const head1 = h('tr', null,
      h('th', { colspan: nIn, scope: 'colgroup', text: 'Vào' }),
      h('th', { colspan: nOut, scope: 'colgroup', class: 'll-sep', text: 'Mục tiêu' }),
      h('th', { colspan: nOut, scope: 'colgroup', class: 'll-sep', text: 'Mạch' }),
      h('th', { 'aria-label': 'Khớp' }));
    const head2 = h('tr', null);
    level.inputs.forEach(i => head2.append(h('th', { scope: 'col', text: i.label || i.id })));
    for (let rep = 0; rep < 2; rep++) {
      level.outs.forEach((o, k) => head2.append(h('th', { scope: 'col', class: k ? '' : 'll-sep', text: o.label || o.id })));
    }
    head2.append(h('th', null));
    const body = h('tbody', null);
    E.targetTable(level).forEach((row, i) => {
      const tr = h('tr', { tabindex: 0, 'data-row': i });
      level.inputs.forEach(inp => tr.append(h('td', { 'data-v': row.inputs[inp.id], text: row.inputs[inp.id] })));
      row.outs.forEach((v, k) => tr.append(h('td', { class: k ? '' : 'll-sep', 'data-v': v, text: v })));
      row.outs.forEach((v, k) => tr.append(h('td', { class: 'll-got' + (k ? '' : ' ll-sep'), text: '–' })));
      tr.append(h('td', { class: 'll-mark', text: '·' }));
      body.append(tr);
    });
    t.append(h('thead', null, head1, head2), body);
  }

  function setRow(i) {
    if (done) return;
    const row = E.combos(level)[i];
    const changed = Object.keys(row).some(k => inputs[k] !== row[k]);
    inputs = Object.assign({}, row);
    if (changed) Sfx.toggleOn();
    update();
  }
  $('ttable').addEventListener('click', e => {
    const tr = e.target.closest('tr[data-row]');
    if (tr) setRow(Number(tr.dataset.row));
  });
  $('ttable').addEventListener('keydown', e => {
    const tr = e.target.closest('tr[data-row]');
    if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setRow(Number(tr.dataset.row)); }
  });

  /* ---------- Khay cổng ---------- */
  const trayCount = type => level.tray.filter(g => g === type).length;
  const placedCount = type => Object.values(placement).filter(g => g === type).length;
  const remaining = type => trayCount(type) - placedCount(type);

  function buildTray() {
    const tray = $('tray');
    tray.textContent = '';
    ORDER.filter(trayCount).forEach((type, i) => {
      const btn = h('button', { class: 'll-piece', type: 'button', 'data-gate': type, 'aria-pressed': 'false', title: `${type} — phím ${i + 1}` },
        gateIcon(type),
        h('span', { class: 'll-piece__name', text: type }),
        h('span', { class: 'll-piece__count' }));
      tray.append(btn);
    });
  }

  function setInfo(type) {
    const el = $('gateInfo');
    el.textContent = '';
    const t = type || selected;
    if (!t) { el.textContent = 'Chọn một cổng để xem định nghĩa.'; return; }
    const g = E.GATES[t];
    el.append(h('b', { text: `${t} · ${g.expr}` }), ` — ${g.desc}`);
  }

  function select(type) {
    selected = type && remaining(type) > 0 ? type : null;
    if (selected) Sfx.pick();
    setInfo();
    update();
  }

  /* ---------- Cập nhật toàn bộ hiển thị từ trạng thái ---------- */
  function update() {
    const v = E.evaluate(level, placement, inputs);
    const tag = x => (x == null ? 'x' : String(x));

    for (const id in netEls) {
      netEls[id].forEach(el => {
        el.setAttribute('data-v', tag(v[id]));
        if (el.tagName === 'text') el.textContent = v[id] == null ? '' : v[id];
      });
    }
    level.inputs.forEach(i => {
      const el = nodeEls[i.id];
      el.setAttribute('data-v', inputs[i.id]);
      el.setAttribute('aria-checked', inputs[i.id] ? 'true' : 'false');
    });
    level.outs.forEach(o => {
      const el = nodeEls[o.id];
      el.setAttribute('data-v', tag(v[o.id]));
      el.setAttribute('aria-label', `Đèn ${o.label || o.id}: ${v[o.id] == null ? 'chưa xác định' : v[o.id] ? 'sáng' : 'tắt'}`);
    });
    E.slots(level).forEach(s => {
      const el = nodeEls[s.id];
      const gate = placement[s.id];
      const holder = el.querySelector('.ll-slot__gate');
      if (holder.dataset.gate !== (gate || '')) {
        holder.textContent = '';
        holder.dataset.gate = gate || '';
        if (gate) holder.append(gateSymbol(gate));
      }
      el.setAttribute('data-filled', gate ? '1' : '0');
      el.setAttribute('data-locked', locked.has(s.id) ? '1' : '0');
      el.setAttribute('aria-label', gate
        ? `Ô ${s.in.length} chân, đang chứa ${gate}${locked.has(s.id) ? ' (gợi ý, cố định)' : ''}`
        : `Ô trống ${s.in.length} chân`);
    });

    // Khay
    document.querySelectorAll('.ll-piece').forEach(btn => {
      const type = btn.dataset.gate;
      const left = remaining(type);
      btn.querySelector('.ll-piece__count').textContent = '×' + left;
      btn.setAttribute('aria-disabled', left ? 'false' : 'true');
      btn.setAttribute('aria-pressed', selected === type ? 'true' : 'false');
      btn.setAttribute('aria-label', `${type}, còn ${left}`);
    });
    const arm = drag && drag.active ? drag.gate : selected;
    if (arm && !done) board.setAttribute('data-arm', E.GATES[arm].arity);
    else board.removeAttribute('data-arm');

    // Bảng chân trị
    const got = E.table(level, placement);
    const want = E.targetTable(level);
    const nIn = level.inputs.length, nOut = level.outs.length;
    document.querySelectorAll('#ttable tbody tr').forEach((tr, i) => {
      const cells = tr.children;
      let ok = true, known = true;
      got[i].outs.forEach((x, k) => {
        const td = cells[nIn + nOut + k];
        const str = x == null ? '–' : String(x);
        if (lastGot[i] && lastGot[i][k] !== x) {
          td.classList.remove('ll-flip');
          void td.offsetWidth;
          td.classList.add('ll-flip');
        }
        td.textContent = str;
        if (x == null) { known = false; td.removeAttribute('data-v'); td.removeAttribute('data-bad'); return; }
        td.setAttribute('data-v', x);
        const bad = x !== want[i].outs[k];
        if (bad) ok = false;
        td.setAttribute('data-bad', bad ? '1' : '0');
      });
      const mark = cells[cells.length - 1];
      mark.textContent = !known ? '·' : ok ? '✓' : '✗';
      if (known) mark.setAttribute('data-ok', ok ? '1' : '0'); else mark.removeAttribute('data-ok');
      const cur = level.inputs.every(inp => got[i].inputs[inp.id] === inputs[inp.id]);
      tr.setAttribute('aria-current', cur ? 'true' : 'false');
      tr.setAttribute('aria-label', `Dòng ${i + 1}: ${!known ? 'mạch chưa đủ cổng' : ok ? 'khớp' : 'chưa khớp'}`);
    });
    lastGot = got.map(r => r.outs.slice());

    const par = E.par(level);
    const m = $('moves');
    m.textContent = '';
    m.append('Lần đặt ', h('b', { text: run.moves }), ` / ${par}`);
    m.classList.toggle('ll-moves--over', run.moves > par);
  }

  /* ---------- Đặt / gỡ cổng ---------- */
  function fx(slotId, cls) {
    const el = nodeEls[slotId];
    el.classList.remove('ll-slot--shake', 'll-slot--pop');
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  /** Đặt cổng vào ô. fromSlot: ô nguồn nếu đang chuyển cổng giữa hai ô. */
  function place(gate, slotId, fromSlot) {
    if (done || slotId === fromSlot) return false;
    const slot = level.nodes.find(n => n.id === slotId);
    if (locked.has(slotId)) { toast('Ô này do gợi ý đặt, không đổi được.'); fx(slotId, 'll-slot--shake'); Sfx.wrong(); return false; }
    if (E.GATES[gate].arity !== slot.in.length) {
      toast(`${gate} có ${E.GATES[gate].arity} chân vào, ô này có ${slot.in.length}.`);
      fx(slotId, 'll-slot--shake');
      Sfx.wrong();
      return false;
    }
    if (!fromSlot && placement[slotId] === gate) return false;
    if (!fromSlot && remaining(gate) <= 0) return false;

    const old = placement[slotId];
    if (fromSlot) {
      // Đổi chỗ nếu cổng cũ vừa với ô nguồn; không thì cổng cũ về khay
      const src = level.nodes.find(n => n.id === fromSlot);
      if (old && E.GATES[old].arity === src.in.length) placement[fromSlot] = old;
      else delete placement[fromSlot];
    }
    placement[slotId] = gate;
    run.moves++;
    Sfx.place();
    if (selected && remaining(selected) <= 0) selected = null;
    setInfo(gate);
    update();
    fx(slotId, 'll-slot--pop');
    checkWin();
    return true;
  }

  function removeFrom(slotId) {
    if (done || !placement[slotId]) return;
    if (locked.has(slotId)) { toast('Ô này do gợi ý đặt, không gỡ được.'); return; }
    delete placement[slotId];
    Sfx.remove();
    update();
  }

  function slotTap(slotId) {
    if (done) return;
    if (selected) { place(selected, slotId); return; }
    if (placement[slotId]) { removeFrom(slotId); return; }
    toast('Chọn một cổng trong khay trước.');
  }

  function toggleInput(id) {
    if (done) return;
    inputs[id] = 1 - inputs[id];
    if (inputs[id]) Sfx.toggleOn(); else Sfx.toggleOff();
    update();
  }

  /* ---------- Kéo thả (chuột + cảm ứng) ---------- */
  let drag = null;

  function cancelDrag() {
    if (!drag) return;
    if (drag.ghost) drag.ghost.remove();
    document.body.classList.remove('ll-dragging');
    drag = null;
    if (level && !screens.play.hidden) update();
  }

  function onDown(e) {
    if (done || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const piece = e.target.closest('.ll-piece');
    const slotEl = e.target.closest('[data-slot]');
    const inEl = e.target.closest('[data-in]');
    if (piece) {
      const gate = piece.dataset.gate;
      drag = { gate, from: null, x: e.clientX, y: e.clientY, active: false, can: remaining(gate) > 0, tap: () => select(selected === gate ? null : gate) };
    } else if (slotEl) {
      const id = slotEl.dataset.slot;
      const gate = placement[id];
      drag = { gate, from: id, x: e.clientX, y: e.clientY, active: false, can: !!gate && !locked.has(id), tap: () => slotTap(id) };
    } else if (inEl) {
      drag = { x: e.clientX, y: e.clientY, active: false, can: false, tap: () => toggleInput(inEl.dataset.in) };
    } else return;
    if (e.pointerType !== 'mouse') e.preventDefault();
  }

  function onMove(e) {
    if (!drag) return;
    if (!drag.active) {
      if (!drag.can || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      drag.active = true;
      drag.ghost = h('div', { class: 'll-ghost' }, gateIcon(drag.gate));
      document.body.append(drag.ghost);
      document.body.classList.add('ll-dragging');
      selected = null;
      setInfo(drag.gate);
      update();
    }
    drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    e.preventDefault();
  }

  function onUp(e) {
    if (!drag) return;
    const d = drag;
    if (!d.active) {
      drag = null;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) d.tap();
      return;
    }
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const slotEl = under && under.closest('[data-slot]');
    cancelDrag();
    if (slotEl) place(d.gate, slotEl.dataset.slot, d.from);
    else if (d.from) removeFrom(d.from);
  }

  screens.play.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', cancelDrag);

  /* ---------- Bàn phím ---------- */
  screens.play.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const piece = e.target.closest('.ll-piece');
    const slotEl = e.target.closest('[data-slot]');
    const inEl = e.target.closest('[data-in]');
    if (!piece && !slotEl && !inEl) return;
    e.preventDefault();
    if (piece) select(selected === piece.dataset.gate ? null : piece.dataset.gate);
    else if (slotEl) slotTap(slotEl.dataset.slot);
    else toggleInput(inEl.dataset.in);
  });
  // Nút khay là <button>: chặn click mặc định để không xử lý hai lần (đã lo ở pointer/keydown)
  $('tray').addEventListener('click', e => e.preventDefault());

  document.addEventListener('keydown', e => {
    if (screens.play.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('result').hidden) {
      if (e.key === 'Escape') go('#');
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (selected) select(null); else go('#'); }
    else if (k === 'h') hint();
    else if (k === 'r') restart();
    else if (/^[1-9]$/.test(k)) {
      const btn = document.querySelectorAll('.ll-piece')[Number(k) - 1];
      if (btn) select(selected === btn.dataset.gate ? null : btn.dataset.gate);
    }
  });

  /* ---------- Gợi ý / làm lại / âm thanh ---------- */
  function hint() {
    if (done) return;
    // Chọn lời giải gần với thế đang xếp nhất, rồi đặt đúng một ô còn sai
    const sols = E.solutions(level);
    const score = s => E.slots(level).filter(x => placement[x.id] === s[x.id]).length;
    const best = sols.reduce((a, b) => (score(b) > score(a) ? b : a));
    const wrong = E.slots(level).filter(s => placement[s.id] !== best[s.id]);
    if (!wrong.length) return;
    const target = wrong[0];
    const gate = best[target.id];
    delete placement[target.id];
    if (remaining(gate) <= 0) {
      const thief = wrong.find(s => placement[s.id] === gate);
      if (thief) delete placement[thief.id];
    }
    placement[target.id] = gate;
    locked.add(target.id);
    run.hints++;
    selected = null;
    Sfx.hint();
    setInfo(gate);
    update();
    fx(target.id, 'll-slot--pop');
    toast(`Gợi ý: ô này là ${gate}. (Mất sao "không dùng gợi ý".)`);
    checkWin();
  }

  function restart() {
    if (level) startLevel(level);
  }

  function syncSound() {
    $('soundBtn').setAttribute('aria-pressed', Sfx.isMuted() ? 'true' : 'false');
    $('soundBtn').title = Sfx.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh';
  }
  $('hintBtn').addEventListener('click', hint);
  $('resetBtn').addEventListener('click', restart);
  $('soundBtn').addEventListener('click', () => { Sfx.toggle(); syncSound(); });

  /* ---------- Thắng ---------- */
  function checkWin() {
    if (done || !E.isSolved(level, placement)) return;
    done = true;
    selected = null;
    // Lưu ngay: người chơi có thể rời màn trước khi bảng kết quả kịp hiện
    const total = E.stars(level, run).total;
    if (total > starsOf(level)) { save.stars[level.id] = total; persist(); }
    update();
    const rows = E.combos(level);
    const finish = () => {
      $('stamp').classList.add('ll-stamp--on');
      Sfx.win();
      sweepTimer = setTimeout(showResult, reduced ? 200 : 850);
    };
    if (reduced) { finish(); return; }
    // Quét lần lượt mọi dòng của bảng chân trị để "nghiệm thu" mạch
    const step = rows.length > 4 ? 150 : 230;
    let i = 0;
    (function sweep() {
      if (i >= rows.length) { finish(); return; }
      inputs = Object.assign({}, rows[i]);
      update();
      Sfx.tick(i);
      i++;
      sweepTimer = setTimeout(sweep, step);
    })();
  }

  function showResult() {
    const res = E.stars(level, run);
    const next = LEVELS[level.index + 1];

    $('resEyebrow').textContent = `Màn ${level.id} · ${level.title}`;
    $('resTitle').textContent = next ? 'Mạch chạy đúng' : 'Hoàn thành sổ thí nghiệm';
    const stars = $('resStars');
    stars.textContent = '';
    stars.setAttribute('aria-label', `${res.total} trên 3 sao`);
    for (let i = 0; i < 3; i++) {
      const s = h('i', { text: i < res.total ? '★' : '☆' });
      if (i < res.total) {
        s.className = 'on';
        s.style.animationDelay = i * 0.16 + 's';
        if (!reduced) setTimeout(() => Sfx.star(i), 120 + i * 160);
      }
      stars.append(s);
    }
    const labels = [
      'Khớp mọi dòng của bảng chân trị',
      'Không dùng gợi ý',
      `Suy luận trước: ${run.moves} lần đặt (chuẩn ${E.par(level)})`,
    ];
    const checks = $('resChecks');
    checks.textContent = '';
    labels.forEach((t, i) => checks.append(h('li', { class: res.checks[i] ? 'on' : '', text: t })));

    const note = $('resNote');
    note.textContent = '';
    note.append(...noteCard(level, false).childNodes);

    const nb = $('nextBtn');
    nb.textContent = next ? 'Màn tiếp →' : 'Xem sổ tay';
    nb.onclick = () => go(next ? '#play/' + next.id : '#book');
    $('result').hidden = false;
    nb.focus();
  }
  $('replayBtn').addEventListener('click', () => { $('result').hidden = true; restart(); });

  /* ---------- Thông báo nhỏ ---------- */
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('ll-toast--on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('ll-toast--on'), ms);
  }

  /* ---------- Khởi động ---------- */
  renderLegend();
  syncSound();
  window.addEventListener('hashchange', route);
  route();
})();
