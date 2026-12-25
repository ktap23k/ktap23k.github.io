#!/usr/bin/env node
/**
 * check-graph-levels.js — kiểm tra game/graph-lab:
 *   1. Engine tính đúng trên các đồ thị nhỏ đã biết đáp án
 *      (BFS/DFS, Dijkstra, cây khung, tô màu, topo, đường dài nhất).
 *   2. Mọi màn hợp lệ: id không trùng, cạnh trỏ tới đỉnh có thật, liên thông / DAG
 *      khi cần, giá trị tối ưu ghi trong màn khớp với engine.
 *   3. Mọi màn giải được: lời giải mẫu thắng với 3 sao, chỉ dùng gợi ý cũng thắng,
 *      chơi ngẫu nhiên rồi dùng gợi ý vẫn thắng.
 *   4. Bản vẽ sạch: không đỉnh nào chồng nhau hay nằm sát một cạnh lạ, không cạnh
 *      nào cắt nhau, nhãn trọng số không đè lên đỉnh, cạnh hay nhãn khác.
 *   5. Mỗi màn có trang sổ tay đầy đủ.
 * Chạy: node tools/check-graph-levels.js
 */
const path = require('path');
const assert = require('assert');
const dir = path.join(__dirname, '..', 'game', 'graph-lab');
const E = require(path.join(dir, 'engine.js'));
const { LEVELS, CHAPTERS } = require(path.join(dir, 'levels.js'));
const NOTES = require(path.join(dir, 'notes.js'));

let failures = 0;
const fail = msg => { failures++; console.error('  ✗ ' + msg); };

/* ── 1. Engine ─────────────────────────────────────────────── */
const mk = (type, nodes, edges, extra) => Object.assign({
  type, directed: false,
  nodes: nodes.split(' ').map((id, i) => ({ id, x: i * 80, y: 0 })),
  edges: edges.split(' ').filter(Boolean).map(s => {
    const m = s.match(/^(\w+)([->])(\w+)(?::(\d+))?$/);
    const e = { a: m[1], b: m[3] };
    if (m[4]) e.w = Number(m[4]);
    return e;
  }),
}, extra);

{ // BFS / DFS trên cây A(B(D,E),C(F))
  const t = mk('bfs', 'A B C D E F', 'A-B A-C B-D B-E C-F', { start: 'A' });
  assert.ok(E.isBfsOrder(t, ['A', 'B', 'C', 'D', 'E', 'F']));
  assert.ok(E.isBfsOrder(t, ['A', 'C', 'B', 'F', 'E', 'D']), 'thứ tự hàng xóm tuỳ ý');
  assert.ok(!E.isBfsOrder(t, ['A', 'B', 'D', 'C', 'E', 'F']), 'BFS không được xuống lớp 2 khi lớp 1 chưa hết');
  assert.ok(!E.isBfsOrder(t, ['A', 'B', 'C', 'F', 'D', 'E']), 'con của B phải ra trước con của C');
  assert.ok(!E.isBfsOrder(t, ['B', 'A', 'C', 'D', 'E', 'F']), 'phải bắt đầu từ start');
  assert.deepStrictEqual(E.bfsNext(t, ['A', 'B']), { from: 'A', options: ['C'], queue: ['A', 'B'] });
  assert.deepStrictEqual(E.bfsNext(t, ['A', 'B', 'C']).queue, ['B', 'C']);
  assert.ok(E.isDfsOrder(t, ['A', 'B', 'D', 'E', 'C', 'F']));
  assert.ok(E.isDfsOrder(t, ['A', 'C', 'F', 'B', 'E', 'D']));
  assert.ok(!E.isDfsOrder(t, ['A', 'B', 'C', 'D', 'E', 'F']), 'DFS phải đi sâu trước');
  assert.ok(!E.isDfsOrder(t, ['A', 'B', 'D', 'C', 'F', 'E']), 'quay lui về đỉnh gần nhất còn lối (B), không phải A');
  assert.deepStrictEqual(E.dfsNext(t, ['A', 'B', 'D']), { from: 'B', options: ['E'], stack: ['A', 'B'] });
  // Chu trình: tam giác + đuôi
  const c = mk('dfs', 'A B C D', 'A-B B-C C-A C-D', { start: 'A' });
  assert.ok(E.isDfsOrder(c, ['A', 'B', 'C', 'D']));
  assert.ok(!E.isDfsOrder(c, ['A', 'B', 'D', 'C']));
  assert.ok(E.isBfsOrder(c, ['A', 'C', 'B', 'D']));
  // Có hướng: A→B, C→A thì C không đến được từ A
  const d = mk('dfs', 'A B C', 'A>B C>A', { start: 'A', directed: true });
  assert.deepStrictEqual([...E.reachable(d, 'A')].sort(), ['A', 'B']);
  assert.deepStrictEqual(E.dfsNext(d, ['A', 'B']).options, []);
}
{ // Dijkstra: ví dụ kinh điển, đáp án 0/7/9/20/20/11
  const g = mk('path', '1 2 3 4 5 6', '1-2:7 1-3:9 1-6:14 2-3:10 2-4:15 3-4:11 3-6:2 4-5:6 5-6:9', { start: '1', target: '5' });
  const { dist } = E.dijkstra(g, '1');
  assert.deepStrictEqual(dist, { 1: 0, 2: 7, 3: 9, 4: 20, 5: 20, 6: 11 });
  assert.deepStrictEqual(E.shortest(g), { dist: 20, path: ['1', '3', '6', '5'] });
  assert.strictEqual(E.pathWeight(g, ['1', '3', '6', '5']), 20);
  assert.strictEqual(E.pathWeight(g, ['1', '5']), null);
  const dg = mk('path', 'S A T', 'S>A:1 T>A:1 S>T:5', { start: 'S', target: 'T', directed: true });
  assert.strictEqual(E.shortest(dg).dist, 5, 'không đi ngược chiều cung');
  assert.strictEqual(E.dijkstra(dg, 'T', true).dist.S, 5, 'Dijkstra ngược');
}
{ // Cây khung: ví dụ 7 đỉnh quen thuộc (Wikipedia, Kruskal), tổng 39
  const g = mk('mst', 'A B C D E F G', 'A-B:7 A-D:5 B-C:8 B-D:9 B-E:7 C-E:5 D-E:15 D-F:6 E-F:8 E-G:9 F-G:11');
  assert.strictEqual(E.mst(g).weight, 39);
  assert.strictEqual(E.mst(g).edges.length, 6);
  assert.strictEqual(E.components(g, []), 7);
  assert.strictEqual(E.components(g, [0, 1]), 5);
  assert.deepStrictEqual(E.treePath(g, [0, 1], 'B', 'D'), ['B', 'A', 'D']);
  assert.strictEqual(E.treePath(g, [0], 'B', 'D'), null);
  assert.strictEqual(E.mst(mk('mst', 'A B C', 'A-B:1')), null, 'không liên thông thì không có cây khung');
  const tri = mk('mst', 'A B C', 'A-B:1 B-C:1 C-A:1');
  assert.deepStrictEqual(E.mst(tri, i => (i === 2 ? 0 : 1)).edges.includes(2), true, 'ưu tiên khi trọng số bằng nhau');
}
{ // Sắc số
  const chi = (n, e) => E.chromatic(mk('color', n, e));
  assert.strictEqual(chi('A', ''), 1);
  assert.strictEqual(chi('A B C D', 'A-B B-C C-D D-A'), 2, 'C4');
  assert.strictEqual(chi('A B C D E', 'A-B B-C C-D D-E E-A'), 3, 'C5');
  assert.strictEqual(chi('A B C D', 'A-B A-C A-D B-C B-D C-D'), 4, 'K4');
  assert.strictEqual(chi('O A B C D E', 'A-B B-C C-D D-E E-A O-A O-B O-C O-D O-E'), 4, 'bánh xe W5');
  assert.strictEqual(chi('O A B C D', 'A-B B-C C-D D-A O-A O-B O-C O-D'), 3, 'bánh xe W4');
  const pet = 'a-b b-c c-d d-e e-a a-f b-g c-h d-i e-j f-h h-j j-g g-i i-f';
  assert.strictEqual(chi('a b c d e f g h i j', pet), 3, 'Petersen');
  const c5 = mk('color', 'A B C D E', 'A-B B-C C-D D-E E-A');
  assert.deepStrictEqual(E.conflicts(c5, { A: 1, B: 1, C: 2 }), [0]);
  assert.strictEqual(E.extendColoring(c5, 2, {}), null);
  assert.strictEqual(E.extendColoring(c5, 3, { A: 1, B: 1 }), null);
  const full = E.extendColoring(c5, 3, { A: 2 });
  assert.strictEqual(full.A, 2);
  assert.strictEqual(E.conflicts(c5, full).length, 0);
}
{ // Topo + đường dài nhất
  const g = mk('crit', 'a b c d e', 'a>b a>c b>d c>d d>e', { directed: true });
  [3, 2, 4, 2, 1].forEach((d, i) => { g.nodes[i].d = d; });
  assert.ok(E.isDag(g));
  assert.ok(E.isTopoOrder(g, ['a', 'c', 'b', 'd', 'e']));
  assert.ok(!E.isTopoOrder(g, ['a', 'b', 'd', 'c', 'e']));
  assert.deepStrictEqual(E.topoReady(g, ['a']), ['b', 'c']);
  assert.deepStrictEqual(E.topoReady(g, ['a', 'b']), ['c']);
  const lp = E.longest(g);
  assert.strictEqual(lp.length, 10);
  assert.deepStrictEqual(lp.path, ['a', 'c', 'd', 'e']);
  const cyc = mk('topo', 'a b c', 'a>b b>c c>a', { directed: true });
  assert.ok(!E.isDag(cyc));
  assert.strictEqual(E.longest(cyc), null);
}
{ // Luật chơi + chấm sao
  const p = mk('path', 'S A B T', 'S-A:2 A-T:6 S-B:4 B-T:3', { start: 'S', target: 'T', optimum: 7, limit: 0 });
  let s = E.init(p);
  assert.strictEqual(E.act(p, s, { t: 'node', id: 'T' }).kind, 'reject', 'T không kề S');
  assert.strictEqual(s.errors, 1);
  E.act(p, s, { t: 'node', id: 'A' });
  assert.strictEqual(E.act(p, s, { t: 'node', id: 'T' }).kind, 'warn', 'tới đích nhưng chưa tối ưu');
  assert.strictEqual(s.won, false);
  assert.strictEqual(E.total(p, s), 8);
  assert.strictEqual(E.act(p, s, { t: 'node', id: 'S' }).kind, 'remove', 'bấm đỉnh phía trước để lùi');
  E.act(p, s, { t: 'edge', i: 2 });
  assert.strictEqual(E.act(p, s, { t: 'node', id: 'T' }).won, true);
  assert.deepStrictEqual(E.stars(p, s), { checks: [true, true, false], total: 2 });
  s = E.init(p);
  E.solve(p).forEach(a => E.act(p, s, a));
  assert.deepStrictEqual(E.stars(p, s), { checks: [true, true, true], total: 3 });

  const m = mk('mst', 'A B C', 'A-B:1 B-C:2 C-A:3', { optimum: 3, limit: 0 });
  s = E.init(m);
  E.act(m, s, { t: 'edge', i: 2 });
  E.act(m, s, { t: 'edge', i: 0 });
  assert.strictEqual(s.won, false, 'cây khung nhưng chưa nhỏ nhất');
  s = E.init(m);
  E.act(m, s, { t: 'edge', i: 0 });
  E.act(m, s, { t: 'edge', i: 1 });
  assert.strictEqual(s.won, true);
  s = E.init(mk('mst', 'A B C D', 'A-B:1 B-C:1 C-A:1 C-D:1', { optimum: 3, limit: 0 }));
  const m4 = mk('mst', 'A B C D', 'A-B:1 B-C:1 C-A:1 C-D:1', { optimum: 3, limit: 0 });
  E.act(m4, s, { t: 'edge', i: 0 });
  E.act(m4, s, { t: 'edge', i: 1 });
  assert.strictEqual(E.act(m4, s, { t: 'edge', i: 2 }).kind, 'reject', 'khép chu trình');
  assert.deepStrictEqual(s.sel, [0, 1]);

  const c = mk('color', 'A B C', 'A-B B-C C-A', { k: 3, limit: 0 });
  s = E.init(c);
  E.act(c, s, { t: 'node', id: 'A', c: 1 });
  assert.strictEqual(E.act(c, s, { t: 'node', id: 'B', c: 1 }).kind, 'reject');
  E.act(c, s, { t: 'node', id: 'B', c: 2 });
  assert.strictEqual(E.act(c, s, { t: 'node', id: 'C', c: 3 }).won, true);
  assert.strictEqual(E.stars(c, s).total, 2);

  const t = mk('topo', 'a b c', 'a>b a>c', { directed: true, limit: 0 });
  s = E.init(t);
  assert.strictEqual(E.act(t, s, { t: 'node', id: 'b' }).kind, 'reject');
  E.act(t, s, { t: 'node', id: 'a' });
  E.act(t, s, { t: 'node', id: 'c' });
  assert.strictEqual(E.act(t, s, { t: 'node', id: 'b' }).won, true);
  s = E.init(t);
  while (!s.won) E.hint(t, s);
  assert.deepStrictEqual(E.stars(t, s), { checks: [true, false, true], total: 2 });
}
console.log('✓ Engine: mọi phép thử đều đạt');

/* ── Hình học ──────────────────────────────────────────────── */
const distPS = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const segCross = (a, b, c, d) => {
  const d1 = cross(a.x, a.y, b.x, b.y, c.x, c.y), d2 = cross(a.x, a.y, b.x, b.y, d.x, d.y);
  const d3 = cross(c.x, c.y, d.x, d.y, a.x, a.y), d4 = cross(c.x, c.y, d.x, d.y, b.x, b.y);
  return d1 * d2 < 0 && d3 * d4 < 0;
};
/** Đoạn thẳng có đi vào hình chữ nhật tâm (cx, cy), nửa cạnh (hw, hh) không. */
const segHitsRect = (ax, ay, bx, by, cx, cy, hw, hh) => {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - (cx - hw)], [dx, cx + hw - ax], [-dy, ay - (cy - hh)], [dy, cy + hh - ay]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
};

function checkLayout(lv, err) {
  const L = E.layout(lv);
  const nodes = Object.values(L.nodes);
  for (const n of nodes) {
    if (n.x - n.hw < 8 || n.x + n.hw > 432 || n.y - n.hh < 8 || n.y + n.hh > 420) err(`đỉnh ${n.id} nằm ngoài khung vẽ`);
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const apart = a.round
        ? Math.hypot(a.x - b.x, a.y - b.y) >= 2 * E.R + 30
        : Math.abs(a.x - b.x) >= a.hw + b.hw + 16 || Math.abs(a.y - b.y) >= a.hh + b.hh + 30;
      if (!apart) err(`hai đỉnh ${a.id} và ${b.id} quá sát nhau`);
    }
  }
  const pt = id => L.nodes[id];
  L.edges.forEach(e => {
    const a = pt(e.a), b = pt(e.b);
    if (Math.hypot(e.x2 - e.x1, e.y2 - e.y1) < 34) err(`cạnh ${e.a}-${e.b} quá ngắn`);
    for (const n of nodes) {
      if (n.id === e.a || n.id === e.b) continue;
      const hit = n.round
        ? distPS(n.x, n.y, a.x, a.y, b.x, b.y) < E.R + 13
        : segHitsRect(a.x, a.y, b.x, b.y, n.x, n.y, n.hw + 12, n.hh + 12);
      if (hit) err(`cạnh ${e.a}-${e.b} chạy sát đỉnh ${n.id}`);
    }
  });
  for (let i = 0; i < L.edges.length; i++) {
    for (let j = i + 1; j < L.edges.length; j++) {
      const p = L.edges[i], q = L.edges[j];
      const shared = [p.a, p.b].filter(x => x === q.a || x === q.b);
      if (shared.length === 2) { err(`cạnh ${p.a}-${p.b} bị lặp`); continue; }
      if (!shared.length) {
        if (segCross(pt(p.a), pt(p.b), pt(q.a), pt(q.b))) err(`cạnh ${p.a}-${p.b} cắt cạnh ${q.a}-${q.b}`);
        continue;
      }
      // Chung một đỉnh: hai cạnh không được gần như trùng hướng
      const o = pt(shared[0]);
      const u = pt(p.a === shared[0] ? p.b : p.a), v = pt(q.a === shared[0] ? q.b : q.a);
      const ang = Math.abs(Math.atan2(cross(o.x, o.y, u.x, u.y, v.x, v.y), (u.x - o.x) * (v.x - o.x) + (u.y - o.y) * (v.y - o.y)));
      if (ang < 0.3) err(`hai cạnh ${p.a}-${p.b} và ${q.a}-${q.b} gần như chồng lên nhau`);
    }
  }
  // Nhãn trọng số
  const labels = L.edges.filter(e => e.w != null);
  labels.forEach((e, i) => {
    for (const n of nodes) {
      const near = n.round ? Math.hypot(e.lx - n.x, e.ly - n.y) < E.R + 14
        : Math.abs(e.lx - n.x) < n.hw + 12 && Math.abs(e.ly - n.y) < n.hh + 12;
      if (near) err(`nhãn trọng số của ${e.a}-${e.b} đè lên đỉnh ${n.id}`);
    }
    for (const o of L.edges) {
      if (o === e) continue;
      if (distPS(e.lx, e.ly, o.x1, o.y1, o.x2, o.y2) < 12) err(`nhãn trọng số của ${e.a}-${e.b} đè lên cạnh ${o.a}-${o.b}`);
    }
    for (let j = i + 1; j < labels.length; j++) {
      const o = labels[j];
      if (Math.hypot(e.lx - o.lx, e.ly - o.ly) < 24) err(`nhãn trọng số của ${e.a}-${e.b} và ${o.a}-${o.b} đè lên nhau`);
    }
  });
  if (L.box.w > E.VIEW_W + 1) err(`bản vẽ rộng ${Math.round(L.box.w)}, vượt khung ${E.VIEW_W}`);
}

/* ── Giải thử ──────────────────────────────────────────────── */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Trạng thái phải luôn hợp lệ theo luật của dạng bài. */
function invariant(lv, s) {
  switch (lv.type) {
    case 'bfs': return E.isBfsOrder(lv, s.seq);
    case 'dfs': return E.isDfsOrder(lv, s.seq);
    case 'topo': return s.seq.every((id, i) => E.topoReady(lv, s.seq.slice(0, i)).includes(id));
    case 'path': return s.seq[0] === lv.start && E.pathWeight(lv, s.seq) != null && new Set(s.seq).size === s.seq.length;
    case 'crit': return E.pathWeight(lv, s.seq) != null && (!s.seq.length || !E.G(lv).inn[s.seq[0]].length);
    case 'mst': return E.components(lv, s.sel) === lv.nodes.length - s.sel.length;
    case 'color': return E.conflicts(lv, s.colors).length === 0 && Object.keys(s.colors).length === s.hist.length;
    default: return false;
  }
}

function checkPlay(lv, err) {
  // a) Lời giải mẫu
  let s = E.init(lv);
  for (const a of E.solve(lv)) E.act(lv, s, a);
  if (!s.won) return err('lời giải mẫu không thắng');
  if (E.stars(lv, s).total !== 3) err(`lời giải mẫu chỉ được ${E.stars(lv, s).total} sao (sai/sửa: ${s.errors})`);
  if (E.act(lv, s, { t: 'undo' }).ok) err('vẫn lùi được sau khi thắng');

  // b) Chỉ dùng gợi ý
  s = E.init(lv);
  let guard = 0;
  while (!s.won && guard++ < 200) E.hint(lv, s);
  if (!s.won) return err('dùng gợi ý liên tục vẫn không thắng');
  if (E.stars(lv, s).total !== 2) err('thắng bằng gợi ý phải được đúng 2 sao');
  if (!invariant(lv, s)) err('trạng thái sau khi thắng bằng gợi ý không hợp lệ');

  // c) Chơi ngẫu nhiên, thỉnh thoảng gợi ý, rồi gợi ý tới cùng
  for (let seed = 1; seed <= 60; seed++) {
    const rnd = rng(seed * 7919 + lv.index);
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    s = E.init(lv);
    try {
      for (let step = 0; step < 50 && !s.won; step++) {
        const x = rnd();
        if (x < 0.1) E.hint(lv, s);
        else if (x < 0.22) E.act(lv, s, { t: 'undo' });
        else if (x < 0.6 || lv.type === 'mst') {
          if (lv.type === 'mst' || lv.type === 'path' || lv.type === 'crit' || x < 0.3) E.act(lv, s, { t: 'edge', i: Math.floor(rnd() * lv.edges.length) });
          else E.act(lv, s, { t: 'node', id: pick(lv.nodes).id, c: Math.floor(rnd() * (lv.k + 1 || 1)) });
        } else E.act(lv, s, { t: 'node', id: pick(lv.nodes).id, c: 1 + Math.floor(rnd() * (lv.k || 1)) });
        if (!invariant(lv, s)) { err(`chơi ngẫu nhiên (seed ${seed}) đưa tới trạng thái sai luật`); return; }
      }
      guard = 0;
      while (!s.won && guard++ < 200) E.hint(lv, s);
      if (!s.won) { err(`chơi ngẫu nhiên (seed ${seed}) rồi gợi ý không thắng được`); return; }
      if (!invariant(lv, s)) { err(`chơi ngẫu nhiên (seed ${seed}): thắng với trạng thái sai luật`); return; }
      if (lv.type === 'path' && E.total(lv, s) !== lv.optimum) err('thắng mà tổng không tối ưu');
      if (lv.type === 'mst' && E.selWeight(lv, s.sel) !== lv.optimum) err('thắng mà cây khung không nhỏ nhất');
    } catch (e) {
      err(`chơi ngẫu nhiên (seed ${seed}) gây lỗi: ${e.message}`);
      return;
    }
  }
}

/* ── 2–5. Màn chơi ─────────────────────────────────────────── */
assert.strictEqual(LEVELS.length, 30, 'phải có 30 màn');
const TYPES = { 1: ['bfs', 'dfs'], 2: ['path'], 3: ['mst'], 4: ['color'], 5: ['topo', 'crit'] };
const ids = new Set();
let maxStars = 0;

for (const lv of LEVELS) {
  const before = failures;
  const err = msg => fail(`[${lv.id}] ${msg}`);

  if (!/^[1-5]-[1-9]$/.test(lv.id)) err('id sai dạng');
  if (ids.has(lv.id)) err('trùng id');
  ids.add(lv.id);
  if (!CHAPTERS.some(c => c.id === lv.chapter)) err('không thuộc chương nào');
  if (!(TYPES[lv.chapter] || []).includes(lv.type)) err(`dạng bài ${lv.type} không thuộc chương ${lv.chapter}`);
  for (const k of ['title', 'goal', 'brief']) if (!lv[k]) err(`thiếu ${k}`);
  if (!Number.isInteger(lv.limit) || lv.limit < 0) err('limit phải là số nguyên không âm');

  const note = NOTES[lv.id];
  if (!note || !note.title || !note.body || !Array.isArray(note.steps) || note.steps.length < 2 || !note.cost || !note.use) err('thiếu trang sổ tay (title, body, steps, cost, use)');

  // Cấu trúc
  const nodeIds = new Set(lv.nodes.map(n => n.id));
  if (nodeIds.size !== lv.nodes.length) err('trùng id đỉnh');
  if (lv.nodes.length < 3) err('quá ít đỉnh');
  for (const n of lv.nodes) if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) err(`đỉnh ${n.id} thiếu toạ độ`);
  const seenEdges = new Set();
  for (const e of lv.edges) {
    if (!nodeIds.has(e.a) || !nodeIds.has(e.b)) { err(`cạnh ${e.a}-${e.b} trỏ tới đỉnh không tồn tại`); continue; }
    if (e.a === e.b) err(`cạnh ${e.a}-${e.b} là khuyên`);
    const key = [e.a, e.b].sort().join('|');
    if (seenEdges.has(key)) err(`cạnh ${e.a}-${e.b} bị lặp`);
    seenEdges.add(key);
    if (e.w != null && (!Number.isInteger(e.w) || e.w <= 0)) err(`cạnh ${e.a}-${e.b} có trọng số không hợp lệ`);
  }
  if (failures > before) continue;

  const weighted = lv.edges.every(e => e.w != null), unweighted = lv.edges.every(e => e.w == null);
  if (!E.isConnected(lv)) err('đồ thị không liên thông');
  let detail = '';
  switch (lv.type) {
    case 'bfs': case 'dfs': {
      if (!nodeIds.has(lv.start)) { err('thiếu start'); break; }
      if (!unweighted) err('màn duyệt không dùng trọng số');
      if (E.reachable(lv, lv.start).size !== lv.nodes.length) err('có đỉnh không đến được từ start');
      detail = `đỉnh: ${lv.nodes.length}`;
      break;
    }
    case 'path': {
      if (!nodeIds.has(lv.start) || !nodeIds.has(lv.target) || lv.start === lv.target) { err('thiếu start/target'); break; }
      if (!weighted) err('mọi cạnh phải có trọng số');
      const best = E.shortest(lv);
      if (!best) { err('không có đường từ start tới target'); break; }
      if (lv.optimum !== best.dist) err(`optimum ghi ${lv.optimum}, engine tính ${best.dist}`);
      // Tham lam (luôn theo cạnh nhẹ nhất) không được trùng đáp án, nếu không màn quá dễ
      const g = E.G(lv), seq = [lv.start];
      while (seq[seq.length - 1] !== lv.target) {
        const opts = g.out[seq[seq.length - 1]].filter(e => !seq.includes(e.to)).sort((p, q) => p.w - q.w);
        if (!opts.length) break;
        seq.push(opts[0].to);
      }
      const greedy = seq[seq.length - 1] === lv.target ? E.pathWeight(lv, seq) : null;
      if (greedy === best.dist) err('đi tham lam theo cạnh nhẹ nhất đã ra đáp án — màn quá dễ');
      detail = `ngắn nhất: ${best.dist} (${best.path.join('→')})  tham lam: ${greedy == null ? 'ngõ cụt' : greedy}`;
      break;
    }
    case 'mst': {
      if (lv.directed) err('cây khung cần đồ thị vô hướng');
      if (!weighted) err('mọi cạnh phải có trọng số');
      const best = E.mst(lv);
      if (!best) { err('không có cây khung'); break; }
      if (lv.optimum !== best.weight) err(`optimum ghi ${lv.optimum}, engine tính ${best.weight}`);
      if (lv.edges.length < lv.nodes.length) err('đồ thị đã là cây — không có gì để chọn');
      detail = `cây khung: ${best.weight}  cạnh: ${lv.edges.length}, cần ${lv.nodes.length - 1}`;
      break;
    }
    case 'color': {
      if (lv.directed) err('tô màu cần đồ thị vô hướng');
      if (!unweighted) err('màn tô màu không dùng trọng số');
      const chi = E.chromatic(lv);
      if (lv.k !== chi) err(`k ghi ${lv.k}, sắc số engine tính ${chi}`);
      if (lv.k < 2 || lv.k > 4) err('k phải từ 2 tới 4');
      if (E.extendColoring(lv, lv.k - 1, {})) err('tô được bằng k − 1 màu');
      detail = `sắc số: ${chi}  cạnh: ${lv.edges.length}`;
      break;
    }
    case 'topo': case 'crit': {
      if (!lv.directed || !E.isDag(lv)) { err('phải là đồ thị có hướng không chu trình'); break; }
      if (lv.shape !== 'pill') err('màn công việc dùng đỉnh dạng thẻ');
      if (!unweighted) err('cạnh phụ thuộc không có trọng số');
      if (!E.isTopoOrder(lv, E.topoOrder(lv))) err('engine trả thứ tự topo sai');
      if (lv.type === 'crit') {
        if (lv.nodes.some(n => !Number.isInteger(n.d) || n.d <= 0)) err('mọi việc phải có thời lượng nguyên dương');
        const best = E.longest(lv);
        if (lv.optimum !== best.length) err(`optimum ghi ${lv.optimum}, engine tính ${best.length}`);
        // Đường găng phải duy nhất, và không phải chuỗi "luôn chọn việc lâu nhất kế tiếp"
        const g = E.G(lv);
        const count = v => (g.out[v].length ? g.out[v].filter(e => best.from[e.to] + E.dur(g.byId[v]) === best.from[v]).reduce((n, e) => n + count(e.to), 0) : 1);
        const nBest = lv.nodes.filter(n => !g.inn[n.id].length && best.from[n.id] === best.length).reduce((n, v) => n + count(v.id), 0);
        if (nBest !== 1) err(`có ${nBest} đường găng, cần đúng 1`);
        detail = `đường găng: ${best.length} (${best.path.join('→')})`;
      } else {
        if (lv.nodes.some(n => n.d != null)) err('màn topo không dùng thời lượng');
        detail = `việc: ${lv.nodes.length}, phụ thuộc: ${lv.edges.length}`;
      }
      break;
    }
    default: err('dạng bài lạ: ' + lv.type);
  }
  if (failures > before) continue;

  checkLayout(lv, err);
  checkPlay(lv, err);
  maxStars += 3;
  if (failures === before) console.log(`✓ ${lv.id}  ${lv.type.padEnd(5)} ${lv.title.padEnd(24)} ${detail}`);
}

for (const id of Object.keys(NOTES)) if (!ids.has(id)) fail(`sổ tay có trang ${id} không ứng với màn nào`);
for (const ch of CHAPTERS) {
  const n = LEVELS.filter(lv => lv.chapter === ch.id).length;
  if (n !== 6) fail(`chương ${ch.roman} có ${n} màn, cần 6`);
}

if (failures) {
  console.error(`\n${failures} lỗi.`);
  process.exit(1);
}
console.log(`\nTất cả ${LEVELS.length} màn đều hợp lệ · tối đa ${maxStars} sao.`);
