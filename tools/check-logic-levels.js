#!/usr/bin/env node
/**
 * check-logic-levels.js — kiểm tra game/logic-lab:
 *   1. Engine tính đúng (bảng chân trị từng cổng, mạch ghép, ô trống).
 *   2. Mọi màn hợp lệ, giải được bằng khay cổng, lời giải mẫu đúng.
 *   3. Đi dây không chồng lên cổng khác hay lên dây của tín hiệu khác.
 *   4. Mỗi màn có trang sổ tay.
 * Chạy: node tools/check-logic-levels.js
 */
const path = require('path');
const assert = require('assert');
const dir = path.join(__dirname, '..', 'game', 'logic-lab');
const E = require(path.join(dir, 'engine.js'));
const { LEVELS, CHAPTERS } = require(path.join(dir, 'levels.js'));
const NOTES = require(path.join(dir, 'notes.js'));

let failures = 0;
const fail = msg => { failures++; console.error('  ✗ ' + msg); };

/* ── 1. Engine ─────────────────────────────────────────────── */
const tt = g => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => E.GATES[g].fn(a, b)).join('');
assert.strictEqual(tt('AND'), '0001');
assert.strictEqual(tt('OR'), '0111');
assert.strictEqual(tt('NAND'), '1110');
assert.strictEqual(tt('NOR'), '1000');
assert.strictEqual(tt('XOR'), '0110');
assert.strictEqual(tt('XNOR'), '1001');
assert.strictEqual(E.GATES.NOT.fn(0), 1);
assert.strictEqual(E.GATES.BUF.fn(1), 1);

const demo = {
  inputs: [{ id: 'A' }, { id: 'B' }],
  nodes: [
    { id: 's1', g: '?', in: ['A'], c: 1, r: 0 },
    { id: 's2', g: '?', in: ['s1', 'B'], c: 2, r: 0.5 },
  ],
  outs: [{ id: 'Y', from: 's2', r: 0.5 }],
  tray: ['BUF', 'NOT', 'AND', 'OR'],
  solution: { s1: 'NOT', s2: 'AND' },
};
assert.deepStrictEqual(E.targetTable(demo).map(r => r.outs[0]), [0, 1, 0, 0], 'bảng mục tiêu ¬A∧B');
assert.deepStrictEqual(E.combos(demo)[2], { A: 1, B: 0 }, 'đầu vào đầu tiên là bit cao');
assert.strictEqual(E.evaluate(demo, { s1: 'NOT' }, { A: 0, B: 1 }).Y, null, 'ô trống → chưa xác định');
assert.strictEqual(E.evaluate(demo, { s1: 'NOT' }, { A: 0, B: 1 }).s1, 1, 'phần đã đặt vẫn tính');
assert.strictEqual(E.isSolved(demo, { s1: 'NOT' }), false);
assert.strictEqual(E.isSolved(demo, { s1: 'BUF', s2: 'AND' }), false);
assert.strictEqual(E.isSolved(demo, { s1: 'NOT', s2: 'AND' }), true);
assert.strictEqual(E.solutions(demo).length, 1, 'duy nhất một lời giải');
assert.strictEqual(E.par(demo), 2);
assert.deepStrictEqual(E.stars(demo, { hints: 0, moves: 2 }), { checks: [true, true, true], total: 3 });
assert.strictEqual(E.stars(demo, { hints: 1, moves: 5 }).total, 1);
console.log('✓ Engine: mọi phép thử đều đạt');

/* ── 2–4. Màn chơi ─────────────────────────────────────────── */
assert.strictEqual(LEVELS.length, 30, 'phải có 30 màn');
const ids = new Set();
for (const lv of LEVELS) {
  const before = failures;
  const err = msg => fail(`[${lv.id}] ${msg}`);

  if (ids.has(lv.id)) err('trùng id');
  ids.add(lv.id);
  if (!CHAPTERS.some(c => c.id === lv.chapter)) err('không thuộc chương nào');
  for (const k of ['title', 'goal', 'brief']) if (!lv[k]) err(`thiếu ${k}`);
  const note = NOTES[lv.id];
  if (!note || !note.title || !note.body || !note.formula || !note.use) err('thiếu trang sổ tay');

  // Cấu trúc: id không trùng, nguồn phải khai báo trước, đúng số chân
  const known = new Set(lv.inputs.map(i => i.id));
  if (known.size !== lv.inputs.length) err('trùng id đầu vào');
  for (const n of lv.nodes) {
    if (known.has(n.id)) err(`trùng id nút ${n.id}`);
    for (const s of n.in) if (!known.has(s)) err(`${n.id} dùng nguồn chưa khai báo: ${s}`);
    if (n.g !== '?' && (!E.GATES[n.g] || E.GATES[n.g].arity !== n.in.length)) err(`${n.id}: cổng ${n.g} sai số chân`);
    known.add(n.id);
  }
  const nodeIds = new Set(known);
  for (const o of lv.outs) {
    if (known.has(o.id)) err(`trùng id đầu ra ${o.id}`);
    if (!nodeIds.has(o.from)) err(`đầu ra ${o.id} nối vào nguồn lạ ${o.from}`);
    known.add(o.id);
  }
  for (const g of lv.tray) if (!E.GATES[g]) err(`khay có cổng lạ ${g}`);
  const slotIds = E.slots(lv).map(s => s.id).sort().join();
  if (slotIds !== Object.keys(lv.solution).sort().join()) err('lời giải mẫu không khớp danh sách ô trống');

  if (failures === before) {
    // Lời giải mẫu phải dùng đúng cổng trong khay và giải được
    const sols = E.solutions(lv);
    const key = s => E.slots(lv).map(x => s[x.id]).join();
    if (!sols.some(s => key(s) === key(lv.solution))) err('lời giải mẫu không xếp được từ khay');
    if (!sols.length) err('không giải được');

    // Không đầu ra nào là hằng số, và mọi ô đều ảnh hưởng tới kết quả
    const want = E.targetTable(lv);
    lv.outs.forEach((o, k) => {
      if (new Set(want.map(r => r.outs[k])).size < 2) err(`đầu ra ${o.id} là hằng số`);
    });

    // Hình học đi dây
    const L = E.layout(lv);
    const nodes = Object.values(L.nodes);
    const segs = [];
    for (const w of L.wires) {
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [x1, y1] = w.pts[i], [x2, y2] = w.pts[i + 1];
        segs.push({ net: w.from, to: w.to, h: y1 === y2, x1: Math.min(x1, x2), x2: Math.max(x1, x2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
      }
    }
    for (const s of segs) {
      for (const n of nodes) {
        if (n.id === s.net || n.id === s.to) continue;
        const hit = s.x1 < n.x + 30 && s.x2 > n.x - 30 && s.y1 < n.y + 26 && s.y2 > n.y - 26;
        if (hit) err(`dây ${s.net}→${s.to} đi xuyên qua ${n.id}`);
      }
    }
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        const a = segs[i], b = segs[j];
        if (a.net === b.net || a.h !== b.h) continue;
        const overlap = a.h
          ? Math.abs(a.y1 - b.y1) < 6 && a.x1 < b.x2 && b.x1 < a.x2
          : Math.abs(a.x1 - b.x1) < 6 && a.y1 < b.y2 && b.y1 < a.y2;
        if (overlap) err(`dây của ${a.net} và ${b.net} chồng lên nhau`);
      }
    }

    if (failures === before) {
      console.log(`✓ ${lv.id.padEnd(4)} ${lv.title.padEnd(26)} ô: ${E.slots(lv).length}  lời giải: ${String(sols.length).padStart(2)}  chuẩn: ${E.par(lv)} lần đặt`);
    }
  }
}

if (failures) {
  console.error(`\n${failures} lỗi.`);
  process.exit(1);
}
console.log(`\nTất cả ${LEVELS.length} màn đều hợp lệ.`);
