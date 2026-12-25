/* =========================================================
   GRAPH LAB — GIAO DIỆN
   Vẽ đồ thị bằng SVG, nhận thao tác chuột / chạm / bàn phím, sổ đo,
   sổ tay, lưu tiến độ. Luật chơi và thuật toán nằm trong engine.js;
   file này chỉ lo hiển thị.
   ========================================================= */
(function () {
  'use strict';

  const E = window.GraphEngine;
  const { CHAPTERS, LEVELS } = window.GraphLevels;
  const NOTES = window.GraphNotes;
  const Sfx = window.GraphSfx;

  const KEY = 'graphlab_v1';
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
  const f1 = n => Math.round(n * 10) / 10;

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

  /* ---------- Mẫu hoạ tiết cho bốn màu (không chỉ dựa vào màu sắc) ---------- */
  function patternDefs() {
    const defs = svg('defs', null);
    const pat = (id, size, ...kids) => defs.append(svg('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' }, ...kids));
    pat('glPat2', 6, svg('path', { class: 'gl-pat', d: 'M-1,7 L7,-1 M-1,1 L1,-1 M5,7 L7,5' }));
    pat('glPat3', 7, svg('circle', { class: 'gl-pat gl-pat--fill', cx: 3.5, cy: 3.5, r: 1.3 }));
    pat('glPat4', 7, svg('path', { class: 'gl-pat', d: 'M0,3.5 H7 M3.5,0 V7' }));
    return defs;
  }
  const swatch = c => {
    const s = svg('svg', { viewBox: '-14 -14 28 28', 'aria-hidden': 'true' });
    s.append(svg('circle', { class: 'gl-swatch__body', r: 12, 'data-color': c }));
    if (c > 1) s.append(svg('circle', { class: 'gl-swatch__pat', r: 12, fill: `url(#glPat${c})` }));
    return s;
  };

  /* =========================================================
     ĐIỀU HƯỚNG (theo hash để nút Back của trình duyệt hoạt động)
     ========================================================= */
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
    if (name === 'play') {
      const lv = LEVELS.find(l => l.id === arg);
      if (lv && isUnlocked(lv)) { show('play'); startLevel(lv); return; }
      location.replace('#');
      return;
    }
    document.title = (name === 'book' ? 'Sổ tay — ' : '') + 'Graph Lab — Ktap Arcade';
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
    const el = h('span', { class: 'gl-lv__stars', 'aria-label': n + ' trên 3 sao' });
    for (let i = 0; i < 3; i++) el.append(i < n ? h('i', { text: '★' }) : '☆');
    return el;
  };

  /** Bản đồ thu nhỏ của một màn, vẽ từ chính toạ độ của màn đó. */
  function thumb(lv) {
    const L = E.layout(lv);
    const b = L.box;
    const s = svg('svg', { class: 'gl-thumb', viewBox: `${f1(b.x)} ${f1(b.y)} ${f1(b.w)} ${f1(b.h)}`, 'aria-hidden': 'true' });
    L.edges.forEach(e => s.append(svg('line', { class: 'gl-thumb__e', x1: L.nodes[e.a].x, y1: L.nodes[e.a].y, x2: L.nodes[e.b].x, y2: L.nodes[e.b].y })));
    Object.values(L.nodes).forEach(n => {
      s.append(n.round
        ? svg('circle', { class: 'gl-thumb__n', cx: n.x, cy: n.y, r: 15 })
        : svg('rect', { class: 'gl-thumb__n', x: n.x - n.hw, y: n.y - n.hh, width: n.hw * 2, height: n.hh * 2, rx: 6 }));
    });
    return s;
  }

  function renderLegend() {
    const ul = $('legend');
    const item = (draw, name, desc) => {
      const s = svg('svg', { viewBox: '0 0 76 40', 'aria-hidden': 'true' });
      draw(s);
      ul.append(h('li', null, s, h('b', { text: name }), h('span', { text: desc })));
    };
    const node = (x, state, extra) => {
      const g = svg('g', Object.assign({ class: 'gl-node', transform: `translate(${x},20)`, 'data-state': state }, extra));
      g.append(svg('circle', { class: 'gl-node__ring', r: 16.5 }), svg('circle', { class: 'gl-node__body', r: 12 }));
      return g;
    };
    const edge = (state, w, arrow) => {
      const g = svg('g', { class: 'gl-edge', 'data-state': state });
      g.append(svg('line', { class: 'gl-edge__line', x1: 8, y1: 20, x2: arrow ? 58 : 68, y2: 20 }),
        svg('line', { class: 'gl-edge__mark', x1: 8, y1: 20, x2: 68, y2: 20 }));
      if (arrow) g.append(svg('polygon', { class: 'gl-edge__arrow', points: '68,20 57,15 57,25' }));
      if (w) g.append(svgText('gl-w', 38, 24.5, w, { 'data-state': state }));
      return g;
    };
    item(s => s.append(node(38, 'idle', { 'data-role': 'start' })), 'Điểm mốc', 'Vòng kép: đỉnh xuất phát hoặc đích');
    item(s => { const n = node(38, 'on'); n.append(svg('circle', { class: 'gl-badge', cx: 11, cy: -11, r: 7.5 }), svgText('gl-badge__t', 11, -7.8, '2')); s.append(n); }, 'Đã thăm', 'Tô đặc, kèm số thứ tự');
    item(s => s.append(edge('idle', '7')), 'Cạnh có trọng số', 'Con số là quãng đường hoặc chi phí');
    item(s => s.append(edge('on', '')), 'Cạnh đã chọn', 'Nét dày có vạch giữa, như đường lớn');
    item(s => s.append(edge('idle', '', true)), 'Cung có hướng', 'Chỉ đi được theo chiều mũi tên');
    item(s => {
      [1, 2, 3, 4].forEach((c, i) => {
        const g = svg('g', { transform: `translate(${11 + i * 18},20) scale(.62)` });
        g.append(svg('circle', { class: 'gl-swatch__body', r: 12, 'data-color': c }));
        if (c > 1) g.append(svg('circle', { class: 'gl-swatch__pat', r: 12, fill: `url(#glPat${c})` }));
        s.append(g);
      });
    }, 'Bốn màu', 'Mỗi màu có hoạ tiết và số riêng');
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
      const list = h('ol', { class: 'gl-levels' });
      lvs.forEach(lv => {
        const open = isUnlocked(lv);
        const b = h('button', { class: 'gl-lv' + (next && lv.id === next.id ? ' gl-lv--next' : ''), type: 'button' },
          thumb(lv),
          h('span', { class: 'gl-lv__id', text: lv.id + (open ? '' : ' · khoá') }),
          h('span', { class: 'gl-lv__title', text: lv.title }),
          starRow(starsOf(lv)));
        if (!open) { b.disabled = true; b.title = 'Giải màn trước để mở'; }
        b.addEventListener('click', () => go('#play/' + lv.id));
        list.append(h('li', null, b));
      });
      wrap.append(h('section', { class: 'gl-ch' },
        h('div', { class: 'gl-ch__head' },
          h('span', { class: 'gl-ch__roman', text: 'Tờ ' + ch.roman }),
          h('div', null, h('h2', { text: ch.title }), h('p', { text: ch.desc })),
          h('span', { class: 'gl-ch__prog', text: `${done} / ${lvs.length}` })),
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
    const steps = h('ol', { class: 'gl-note__steps' });
    n.steps.forEach(t => steps.append(h('li', { text: t })));
    const card = h('article', { class: 'gl-note', id: 'note-' + lv.id },
      h('span', { class: 'gl-note__id', text: 'Trang ' + lv.id }),
      h('h3', { text: n.title }),
      h('p', { text: n.body }),
      steps,
      h('p', { class: 'gl-note__meta' }, h('b', { text: 'Độ phức tạp' }), n.cost),
      h('p', { class: 'gl-note__meta' }, h('b', { text: 'Ứng dụng' }), n.use));
    if (withLink) card.append(h('a', { class: 'gl-note__play', href: '#play/' + lv.id, text: 'Chơi lại màn ' + lv.id + ' →' }));
    return card;
  }

  function renderBook(focusId) {
    const body = $('bookBody');
    body.textContent = '';
    CHAPTERS.forEach(ch => {
      const grid = h('div', { class: 'gl-book__grid' });
      LEVELS.filter(lv => lv.chapter === ch.id).forEach(lv => {
        if (starsOf(lv)) grid.append(noteCard(lv, true));
        else grid.append(h('article', { class: 'gl-note gl-note--locked' },
          h('span', { class: 'gl-note__id', text: 'Trang ' + lv.id }),
          h('h3', { text: 'Chưa mở' }),
          h('p', { text: `Giải màn ${lv.id} — "${lv.title}" để mở trang này.` })));
      });
      const title = h('h2', null, h('i', { text: ch.roman }), ch.title);
      body.append(h('section', { class: 'gl-book__ch' }, title, grid));
    });
    const target = focusId && $('note-' + focusId);
    if (target) {
      target.scrollIntoView({ block: 'center' });
      target.classList.add('gl-note--flash');
    }
  }

  /* =========================================================
     MÀN CHƠI
     ========================================================= */
  let level = null;
  let L = null;            // hình học bản vẽ
  let state = null;        // trạng thái luật chơi (engine)
  let color = 1;           // màu đang cầm (chương IV)
  let nodeEls = {};        // id → { g, inner, badge, badgeT }
  let edgeEls = [];        // i → { g, w }
  let streak = 0;          // số bước đúng liên tiếp, để lên nốt

  const board = $('board');
  const TIPS = {
    bfs: 'Bấm một hàng xóm chưa thăm của đỉnh đang ở đầu hàng đợi.',
    dfs: 'Bấm một hàng xóm chưa thăm của đỉnh trên cùng ngăn xếp.',
    path: 'Bấm một đỉnh kề để nối dài lộ trình. Bấm lại một đỉnh phía trước để lùi về đó.',
    mst: 'Bấm một cạnh để chọn, bấm lần nữa để bỏ.',
    color: 'Chọn màu rồi bấm vào đỉnh. Bấm lại cùng màu để xoá.',
    topo: 'Bấm việc nào không còn chờ tiền đề nào.',
    crit: 'Bấm việc mở đầu rồi lần theo mũi tên. Bấm lại một việc phía trước để lùi về đó.',
  };
  const isOrder = t => t === 'bfs' || t === 'dfs' || t === 'topo';
  const name = id => E.nm(level, id);

  function startLevel(lv) {
    clearTimeout(winTimer);
    level = lv;
    L = E.layout(lv);
    state = E.init(lv);
    color = 1;
    streak = 0;

    const ch = CHAPTERS.find(c => c.id === lv.chapter);
    $('lvId').textContent = `${ch.roman} · ${lv.id}`;
    $('lvTitle').textContent = lv.title;
    $('lvGoal').textContent = lv.goal;
    $('lvBrief').textContent = lv.brief;
    $('boardCap').textContent = `Tờ ${ch.roman} · hình ${lv.id.replace('-', '.')} — ${lv.title}`;
    $('stamp').classList.remove('gl-stamp--on');
    $('play').setAttribute('data-type', lv.type);
    document.title = `${lv.id} ${lv.title} — Graph Lab`;

    buildBoard();
    buildPalette();
    say(TIPS[lv.type], 'tip', true);
    update();
  }

  /* ---------- Vẽ bản đồ ---------- */
  function buildBoard() {
    board.textContent = '';
    nodeEls = {};
    edgeEls = [];
    const b = L.box;
    board.setAttribute('viewBox', `${f1(b.x)} ${f1(b.y)} ${f1(b.w)} ${f1(b.h)}`);
    board.style.maxWidth = Math.round(b.w * 1.42) + 'px';
    board.setAttribute('data-type', level.type);

    const gE = svg('g', null), gW = svg('g', null), gN = svg('g', null);
    const edgeClick = level.type === 'mst' || level.type === 'path' || level.type === 'crit';

    L.edges.forEach(e => {
      const ux = Math.cos(e.angle), uy = Math.sin(e.angle);
      const tipX = e.x2, tipY = e.y2;
      const endX = level.directed ? tipX - ux * 8 : tipX, endY = level.directed ? tipY - uy * 8 : tipY;
      const pos = { x1: f1(e.x1), y1: f1(e.y1), x2: f1(endX), y2: f1(endY) };
      const g = svg('g', { class: 'gl-edge', 'data-i': e.i, 'data-fx': f1((e.x1 + e.x2) / 2), 'data-fy': f1((e.y1 + e.y2) / 2) },
        svg('line', Object.assign({ class: 'gl-edge__hit' }, pos)),
        svg('line', Object.assign({ class: 'gl-edge__line' }, pos)),
        svg('line', Object.assign({ class: 'gl-edge__mark' }, pos)));
      if (level.directed) {
        const bx = tipX - ux * 11, by = tipY - uy * 11;
        g.append(svg('polygon', { class: 'gl-edge__arrow', points: `${f1(tipX)},${f1(tipY)} ${f1(bx - uy * 5)},${f1(by + ux * 5)} ${f1(bx + uy * 5)},${f1(by - ux * 5)}` }));
      }
      if (edgeClick) g.setAttribute('data-click', '1');
      if (level.type === 'mst') { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); }
      gE.append(g);
      let w = null;
      if (e.w != null) {
        w = svgText('gl-w', f1(e.lx), f1(e.ly + 4.5), e.w, { 'data-i': e.i });
        if (edgeClick) w.setAttribute('data-click', '1');
        gW.append(w);
      }
      edgeEls[e.i] = { g, w };
    });

    Object.values(L.nodes).forEach(n => {
      const inner = svg('g', { class: 'gl-node', tabindex: 0, role: 'button', 'data-id': n.id, 'data-fx': n.x, 'data-fy': n.y });
      let bx, by;
      if (n.round) {
        inner.append(
          svg('circle', { class: 'gl-node__hit', r: E.R + 8 }), // vùng chạm rộng hơn hình vẽ, cho ngón tay
          svg('circle', { class: 'gl-node__ring', r: E.R + 5 }),
          svg('circle', { class: 'gl-node__body', r: E.R }),
          svg('circle', { class: 'gl-node__pat', r: E.R - 1 }),
          svgText('gl-node__label', 0, 5.6, n.label));
        bx = 15; by = -15;
      } else {
        const box = { x: -n.hw, y: -n.hh, width: n.hw * 2, height: n.hh * 2, rx: 7 };
        inner.append(
          svg('rect', { class: 'gl-node__hit', x: -n.hw - 6, y: -n.hh - 8, width: n.hw * 2 + 12, height: n.hh * 2 + 16 }),
          svg('rect', Object.assign({ class: 'gl-node__ring' }, { x: -n.hw - 4.5, y: -n.hh - 4.5, width: n.hw * 2 + 9, height: n.hh * 2 + 9, rx: 11 })),
          svg('rect', Object.assign({ class: 'gl-node__body' }, box)));
        if (n.d != null) {
          inner.append(
            svgText('gl-node__label gl-node__label--task', -13, 4.2, n.label),
            svg('line', { class: 'gl-node__div', x1: n.hw - 27, y1: -n.hh + 5, x2: n.hw - 27, y2: n.hh - 5 }),
            svgText('gl-node__dur', n.hw - 13.5, 4.6, n.d));
        } else {
          inner.append(svgText('gl-node__label gl-node__label--task', 0, 4.2, n.label));
        }
        bx = n.hw - 3; by = -n.hh - 1;
      }
      const badge = svg('circle', { class: 'gl-badge', cx: bx, cy: by, r: 8.5 });
      const badgeT = svgText('gl-badge__t', bx, by + 3.6, '');
      inner.append(badge, badgeT);
      gN.append(svg('g', { transform: `translate(${n.x},${n.y})` }, inner));
      nodeEls[n.id] = { inner, badgeT };
    });
    board.append(gE, gW, gN);
  }

  function buildPalette() {
    const pal = $('palette');
    pal.textContent = '';
    pal.hidden = level.type !== 'color';
    if (pal.hidden) return;
    for (let c = 1; c <= level.k; c++) {
      const btn = h('button', { class: 'gl-swatch', type: 'button', 'data-color': c, title: `Màu ${c} — phím ${c}` },
        swatch(c), h('span', { text: c }));
      btn.addEventListener('click', () => pickColor(c));
      pal.append(btn);
    }
  }
  function pickColor(c) {
    if (level.type !== 'color' || c > level.k) return;
    color = c;
    Sfx.pick();
    update();
  }

  /* ---------- Sổ đo (bảng bên cạnh) ---------- */
  const chip = (text, cls) => h('span', { class: 'gl-chip' + (cls ? ' ' + cls : ''), text });
  function chipRow(ids, opts) {
    const row = h('span', { class: 'gl-chips' });
    if (!ids.length) { row.append(h('span', { class: 'gl-chips__empty', text: opts && opts.empty ? opts.empty : '—' })); return row; }
    ids.forEach((id, i) => {
      if (i && opts && opts.sep) row.append(h('span', { class: 'gl-chips__sep', text: opts.sep(i) }));
      row.append(chip(opts && opts.text ? opts.text(id, i) : name(id), opts && opts.mark === i ? 'gl-chip--mark' : ''));
    });
    return row;
  }
  const rowEl = (label, value) => h('div', { class: 'gl-row' }, h('dt', { text: label }), h('dd', null, value));

  function renderPanel() {
    const s = state, t = level.type;
    const dl = h('dl', { class: 'gl-rows' });
    const arrow = () => '→';
    if (t === 'bfs') {
      const nx = E.bfsNext(level, s.seq);
      dl.append(rowEl('Thứ tự thăm', chipRow(s.seq, { sep: arrow })),
        rowEl('Hàng đợi · đầu ở bên trái', chipRow(nx.queue, { mark: 0, empty: 'rỗng — đã thăm hết' })));
    } else if (t === 'dfs') {
      const nx = E.dfsNext(level, s.seq);
      dl.append(rowEl('Thứ tự thăm', chipRow(s.seq, { sep: arrow })),
        rowEl('Ngăn xếp · đỉnh ở bên phải', chipRow(nx.stack, { mark: nx.stack.length - 1, empty: 'rỗng — đã thăm hết' })));
    } else if (t === 'topo') {
      dl.append(rowEl('Thứ tự thực hiện', chipRow(s.seq, { text: (id, i) => `${i + 1}. ${name(id)}`, empty: 'chưa xếp việc nào' })),
        rowEl('Còn lại', h('span', { class: 'gl-num', text: `${level.nodes.length - s.seq.length} việc` })));
    } else if (t === 'path') {
      dl.append(rowEl('Lộ trình', chipRow(s.seq, { sep: i => `—${level.edges[s.via[i]].w}→` })),
        rowEl('Tổng quãng đường', h('span', { class: 'gl-num gl-num--big', text: E.total(level, s) })));
      if (s.won) dl.append(rowEl('Kết luận', h('span', { class: 'gl-ok', text: `${level.optimum} là ngắn nhất ✓` })));
    } else if (t === 'crit') {
      dl.append(rowEl('Chuỗi việc', chipRow(s.seq, { sep: arrow, text: id => `${name(id)} ${E.dur(E.G(level).byId[id])}`, empty: 'chưa chọn việc mở đầu' })),
        rowEl('Tổng thời lượng', h('span', { class: 'gl-num gl-num--big', text: E.total(level, s) })));
      if (s.won) dl.append(rowEl('Kết luận', h('span', { class: 'gl-ok', text: `${level.optimum} là dài nhất — đây là đường găng ✓` })));
    } else if (t === 'mst') {
      dl.append(
        rowEl('Cạnh đã chọn', chipRow(s.sel, { text: i => `${E.edgeName(level, i)} · ${level.edges[i].w}`, empty: 'chưa chọn cạnh nào' })),
        rowEl('Số mảnh rời nhau', h('span', { class: 'gl-num', text: E.components(level, s.sel) })),
        rowEl('Tổng trọng số', h('span', { class: 'gl-num gl-num--big', text: E.selWeight(level, s.sel) })));
      if (s.won) dl.append(rowEl('Kết luận', h('span', { class: 'gl-ok', text: `${level.optimum} là nhỏ nhất ✓` })));
    } else {
      const used = [];
      for (let c = 1; c <= level.k; c++) {
        const n = Object.values(s.colors).filter(x => x === c).length;
        used.push(h('span', { class: 'gl-chip gl-chip--color' }, swatch(c), `${c} × ${n}`));
      }
      const row = h('span', { class: 'gl-chips' });
      row.append(...used);
      dl.append(rowEl('Màu đã dùng', row),
        rowEl('Chưa tô', chipRow(level.nodes.map(n => n.id).filter(id => !s.colors[id]), { empty: 'đã tô hết ✓' })));
    }
    const body = $('panelBody');
    body.textContent = '';
    body.append(dl);
  }

  /* ---------- Cập nhật toàn bộ hiển thị từ trạng thái ---------- */
  function update() {
    const s = state, t = level.type, g = E.G(level);
    const nState = {}, badge = {}, eState = {}, locked = new Set(), lockedE = new Set();
    let head = null;

    if (t === 'bfs' || t === 'dfs') head = E.seqNext(level, s.seq).from;
    if (t === 'path' || t === 'crit') head = s.seq[s.seq.length - 1] || null;
    s.seq.forEach((id, i) => {
      nState[id] = 'on';
      if (isOrder(t)) badge[id] = i + 1;
      if (s.hints && i < s.floor && !(i === 0 && t !== 'crit' && t !== 'topo')) locked.add(id);
    });
    if (head && !s.won) nState[head] = 'head';
    s.via.forEach(i => { if (i != null) eState[i] = 'on'; });
    if (t === 'topo') level.edges.forEach((e, i) => { if (s.seq.includes(e.a)) eState[i] = 'met'; });
    if (t === 'mst') {
      s.sel.forEach(i => { eState[i] = 'on'; nState[level.edges[i].a] = 'on'; nState[level.edges[i].b] = 'on'; });
      s.locked.forEach(i => lockedE.add(i));
    }
    if (t === 'color') {
      s.locked.forEach(id => locked.add(id));
      for (const id in s.colors) badge[id] = s.colors[id];
    }

    level.nodes.forEach(n => {
      const el = nodeEls[n.id], st = nState[n.id] || 'idle';
      const c = s.colors[n.id] || 0;
      el.inner.setAttribute('data-state', st);
      el.inner.setAttribute('data-color', c);
      el.inner.setAttribute('data-locked', locked.has(n.id) ? '1' : '0');
      el.inner.setAttribute('data-role', n.id === level.start ? 'start' : n.id === level.target ? 'target' : '');
      el.inner.setAttribute('data-badge', badge[n.id] ? '1' : '0');
      el.badgeT.textContent = badge[n.id] || '';
      const pat = el.inner.querySelector('.gl-node__pat');
      if (pat) pat.setAttribute('fill', c > 1 ? `url(#glPat${c})` : 'none');
      let desc = t === 'topo' || t === 'crit' ? 'Việc ' : 'Đỉnh ';
      desc += name(n.id);
      if (n.d != null) desc += `, thời lượng ${n.d}`;
      if (n.id === level.start) desc += ', điểm xuất phát';
      if (n.id === level.target) desc += ', đích';
      if (t === 'color') desc += c ? `, màu ${c}` : ', chưa tô';
      else if (isOrder(t)) desc += badge[n.id] ? `, thứ ${badge[n.id]}` : ', chưa chọn';
      else if (t !== 'mst') desc += st === 'idle' ? '' : ', đang nằm trên lộ trình';
      if (locked.has(n.id)) desc += ', do gợi ý đặt';
      el.inner.setAttribute('aria-label', desc);
    });
    level.edges.forEach((e, i) => {
      const el = edgeEls[i], st = eState[i] || 'idle';
      el.g.setAttribute('data-state', st);
      el.g.setAttribute('data-locked', lockedE.has(i) ? '1' : '0');
      if (el.w) el.w.setAttribute('data-state', st);
      el.g.setAttribute('aria-label', `Cạnh ${E.edgeName(level, i)}${e.w != null ? ', trọng số ' + e.w : ''}${st === 'on' ? ', đã chọn' : ''}${lockedE.has(i) ? ', do gợi ý chọn' : ''}`);
    });
    if (t === 'color' && !s.won) board.setAttribute('data-arm', color); else board.removeAttribute('data-arm');
    board.toggleAttribute('data-won', s.won);

    document.querySelectorAll('.gl-swatch').forEach(btn => {
      const on = Number(btn.dataset.color) === color;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', `Màu ${btn.dataset.color}${on ? ', đang chọn' : ''}`);
    });

    // Thanh số liệu
    const n = level.nodes.length;
    const main = $('hudMain');
    main.textContent = '';
    const kv = (label, value) => main.append(h('span', null, label + ' ', h('b', { text: value })));
    if (t === 'bfs' || t === 'dfs') kv('Đã thăm', `${s.seq.length} / ${n}`);
    else if (t === 'topo') kv('Đã xếp', `${s.seq.length} / ${n}`);
    else if (t === 'path') kv('Tổng', E.total(level, s));
    else if (t === 'crit') kv('Tổng', E.total(level, s));
    else if (t === 'mst') { kv('Cạnh', `${s.sel.length} / ${n - 1}`); kv('Tổng', E.selWeight(level, s.sel)); }
    else kv('Đã tô', `${s.hist.length} / ${n}`);
    const err = $('hudErr');
    err.textContent = '';
    err.append('Sai · sửa ', h('b', { text: s.errors }), ` / ${level.limit}`);
    err.classList.toggle('gl-hud__err--over', s.errors > level.limit);

    $('undoBtn').disabled = s.won;
    $('hintBtn').disabled = s.won;
    renderPanel();
  }

  /* ---------- Phản hồi ---------- */
  let toastTimer = null;
  function toast(msg, ms) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('gl-toast--on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('gl-toast--on'), ms || Math.min(6500, 2200 + msg.length * 38));
  }
  function say(msg, kind, quiet) {
    const el = $('panelMsg');
    el.textContent = msg;
    el.setAttribute('data-kind', kind || 'info');
    if (!quiet) toast(msg);
    else $('toast').classList.remove('gl-toast--on');
  }
  function fx(el, cls) {
    if (!el || reduced) return;
    el.classList.remove('gl-fx-shake', 'gl-fx-pop');
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }
  const elOf = r => (r.node != null && nodeEls[r.node] ? nodeEls[r.node].inner : r.edge != null && edgeEls[r.edge] ? edgeEls[r.edge].g : null);

  function after(r) {
    update();
    const el = elOf(r);
    if (r.kind === 'reject') { streak = 0; Sfx.wrong(); fx(el, 'gl-fx-shake'); }
    else if (r.kind === 'remove') { streak = 0; Sfx.remove(); }
    else if (r.kind === 'warn') { streak = 0; Sfx.warn(); fx(el, 'gl-fx-pop'); }
    else if (r.kind === 'hint') { Sfx.hint(); fx(el, 'gl-fx-pop'); }
    else if (r.kind === 'add') { Sfx.step(streak++); fx(el, 'gl-fx-pop'); }
    if (r.msg) say(r.msg, r.kind);
    else if (r.kind === 'add' || r.kind === 'remove') say(TIPS[level.type], 'tip', true);
    if (state.won) win();
  }

  function tapNode(id) {
    if (!level || state.won) return;
    after(E.act(level, state, { t: 'node', id, c: color }));
  }
  function tapEdge(i) {
    if (!level || state.won) return;
    const t = level.type;
    if (t !== 'mst' && t !== 'path' && t !== 'crit') return;
    after(E.act(level, state, { t: 'edge', i }));
  }
  function undo() {
    if (!level || state.won) return;
    after(E.undo(level, state));
  }
  function hint() {
    if (!level || state.won) return;
    const r = E.hint(level, state);
    after(r);
  }
  function restart() {
    if (level) { $('result').hidden = true; startLevel(level); }
  }

  /* ---------- Chuột / chạm ---------- */
  board.addEventListener('click', e => {
    const nodeEl = e.target.closest('[data-id]');
    if (nodeEl) { tapNode(nodeEl.dataset.id); return; }
    const edgeEl = e.target.closest('[data-i]');
    if (edgeEl) tapEdge(Number(edgeEl.dataset.i));
  });

  /* ---------- Bàn phím ---------- */
  const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  board.addEventListener('keydown', e => {
    const el = e.target.closest('[tabindex]');
    if (!el) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (el.dataset.id != null) tapNode(el.dataset.id); else tapEdge(Number(el.dataset.i));
      return;
    }
    const dir = DIRS[e.key];
    if (!dir) return;
    e.preventDefault();
    // Phần tử gần nhất theo hướng mũi tên
    const x = Number(el.dataset.fx), y = Number(el.dataset.fy);
    let best = null, bestScore = Infinity;
    board.querySelectorAll('[tabindex]').forEach(o => {
      if (o === el) return;
      const dx = Number(o.dataset.fx) - x, dy = Number(o.dataset.fy) - y;
      const along = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1] - dy * dir[0]);
      if (along < 8 || side > along * 2.2) return;
      const score = along + side * 1.6;
      if (score < bestScore) { bestScore = score; best = o; }
    });
    if (best) best.focus();
  });

  document.addEventListener('keydown', e => {
    if (screens.play.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('result').hidden) {
      if (e.key === 'Escape') go('#');
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'escape') go('#');
    else if (k === 'h') hint();
    else if (k === 'r') restart();
    else if (k === 'z' || k === 'backspace') { e.preventDefault(); undo(); }
    else if (/^[1-4]$/.test(k)) pickColor(Number(k));
  });

  function syncSound() {
    $('soundBtn').setAttribute('aria-pressed', Sfx.isMuted() ? 'true' : 'false');
    $('soundBtn').title = Sfx.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh';
  }
  $('hintBtn').addEventListener('click', hint);
  $('undoBtn').addEventListener('click', undo);
  $('resetBtn').addEventListener('click', restart);
  $('soundBtn').addEventListener('click', () => { Sfx.toggle(); syncSound(); });

  /* ---------- Thắng ---------- */
  function win() {
    // Lưu ngay: người chơi có thể rời màn trước khi bảng kết quả kịp hiện
    const total = E.stars(level, state).total;
    if (total > starsOf(level)) { save.stars[level.id] = total; persist(); }
    $('stamp').classList.add('gl-stamp--on');
    $('toast').classList.remove('gl-toast--on');
    Sfx.win();
    clearTimeout(winTimer);
    winTimer = setTimeout(showResult, reduced ? 250 : 950);
  }

  function solvedText() {
    const o = level.optimum;
    switch (level.type) {
      case 'bfs': return 'Thăm đủ mọi đỉnh theo một thứ tự BFS hợp lệ';
      case 'dfs': return 'Thăm đủ mọi đỉnh theo một thứ tự DFS hợp lệ';
      case 'path': return `Tìm ra lộ trình ngắn nhất, tổng ${o}`;
      case 'mst': return `Dựng được cây khung nhỏ nhất, tổng ${o}`;
      case 'color': return `Tô đúng bằng ${level.k} màu — bằng đúng sắc số`;
      case 'topo': return 'Xếp được một thứ tự topo hợp lệ';
      default: return `Tìm ra đường găng, dài ${o}`;
    }
  }

  function showResult() {
    const res = E.stars(level, state);
    const next = LEVELS[level.index + 1];

    $('resEyebrow').textContent = `Màn ${level.id} · ${level.title}`;
    $('resTitle').textContent = next ? 'Đo xong một tờ' : 'Hoàn thành tập bản đồ';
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
      solvedText(),
      'Không dùng gợi ý',
      `Suy luận trước: ${state.errors} lần sai/sửa (mức cho phép ${level.limit})`,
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
    $('result').scrollTop = 0;
    nb.focus();
  }
  $('replayBtn').addEventListener('click', restart);

  /* ---------- Khởi động ---------- */
  // Mẫu hoạ tiết dùng chung cho chú giải và bảng màu (ngoài bản vẽ)
  const defsHost = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }, patternDefs());
  document.querySelector('.gl-page').append(defsHost); // trong .gl-page để hoạ tiết nhận biến màu của trang
  renderLegend();
  syncSound();
  window.addEventListener('hashchange', route);
  route();
})();
