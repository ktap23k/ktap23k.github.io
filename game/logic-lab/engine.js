/* =========================================================
   LOGIC LAB — ENGINE
   Tính mạch, bảng chân trị, chấm sao và đi dây. Không đụng DOM,
   chạy được cả trong trình duyệt lẫn Node (tools/check-logic-levels.js).
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LogicEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GATES = {
    BUF:  { arity: 1, fn: a => a,                 vi: 'Đệm',        expr: 'Y = A',        desc: 'Ra đúng bằng vào — chỉ là một đoạn dây có khuếch đại.' },
    NOT:  { arity: 1, fn: a => 1 - a,             vi: 'Đảo',        expr: 'Y = ¬A',       desc: 'Lật tín hiệu: vào 0 ra 1, vào 1 ra 0.' },
    AND:  { arity: 2, fn: (a, b) => a & b,        vi: 'Và',         expr: 'Y = A ∧ B',    desc: 'Ra 1 chỉ khi cả hai đầu vào đều là 1.' },
    OR:   { arity: 2, fn: (a, b) => a | b,        vi: 'Hoặc',       expr: 'Y = A ∨ B',    desc: 'Ra 1 khi có ít nhất một đầu vào là 1.' },
    NAND: { arity: 2, fn: (a, b) => 1 - (a & b),  vi: 'Và-đảo',     expr: 'Y = ¬(A ∧ B)', desc: 'AND rồi đảo: ra 0 chỉ khi cả hai đầu vào đều là 1.' },
    NOR:  { arity: 2, fn: (a, b) => 1 - (a | b),  vi: 'Hoặc-đảo',   expr: 'Y = ¬(A ∨ B)', desc: 'OR rồi đảo: ra 1 chỉ khi cả hai đầu vào đều là 0.' },
    XOR:  { arity: 2, fn: (a, b) => a ^ b,        vi: 'Hoặc loại trừ', expr: 'Y = A ⊕ B', desc: 'Ra 1 khi hai đầu vào khác nhau.' },
    XNOR: { arity: 2, fn: (a, b) => 1 - (a ^ b),  vi: 'Tương đương', expr: 'Y = ¬(A ⊕ B)', desc: 'Ra 1 khi hai đầu vào giống nhau.' },
  };

  const slots = level => level.nodes.filter(n => n.g === '?');

  /** Tính giá trị mọi nút với một bộ đầu vào. null = chưa xác định (ô phía trước còn trống). */
  function evaluate(level, placement, inputs) {
    const v = Object.assign({}, inputs);
    for (const n of level.nodes) {
      const gate = n.g === '?' ? placement[n.id] : n.g;
      const ins = n.in.map(id => v[id]);
      v[n.id] = !gate || ins.some(x => x == null) ? null : GATES[gate].fn(...ins);
    }
    for (const o of level.outs) v[o.id] = v[o.from];
    return v;
  }

  /** Mọi tổ hợp đầu vào, đầu vào đầu tiên là bit cao nhất. */
  function combos(level) {
    const n = level.inputs.length;
    const rows = [];
    for (let i = 0; i < 1 << n; i++) {
      const row = {};
      level.inputs.forEach((inp, k) => { row[inp.id] = (i >> (n - 1 - k)) & 1; });
      rows.push(row);
    }
    return rows;
  }

  function table(level, placement) {
    return combos(level).map(inputs => {
      const v = evaluate(level, placement, inputs);
      return { inputs, outs: level.outs.map(o => v[o.id]) };
    });
  }

  const targetTable = level => table(level, level.solution);

  function isSolved(level, placement) {
    if (slots(level).some(s => !placement[s.id])) return false;
    const got = table(level, placement);
    const want = targetTable(level);
    return got.every((row, i) => row.outs.every((x, k) => x === want[i].outs[k]));
  }

  /** Duyệt mọi cách xếp cổng trong khay vào các ô; trả về các cách giải được. */
  function solutions(level, limit = Infinity) {
    const ss = slots(level);
    const left = {};
    level.tray.forEach(g => { left[g] = (left[g] || 0) + 1; });
    const found = [];
    const cur = {};
    (function rec(i) {
      if (found.length >= limit) return;
      if (i === ss.length) {
        if (isSolved(level, cur)) found.push(Object.assign({}, cur));
        return;
      }
      for (const g of Object.keys(left)) {
        if (!left[g] || GATES[g].arity !== ss[i].in.length) continue;
        left[g]--; cur[ss[i].id] = g;
        rec(i + 1);
        left[g]++; delete cur[ss[i].id];
      }
    })(0);
    return found;
  }

  /** Số lần đặt cổng tối đa để còn được sao "suy luận trước". */
  function par(level) {
    const n = slots(level).length;
    return n + Math.floor(n / 3);
  }

  function stars(level, run) {
    const checks = [true, run.hints === 0, run.moves <= par(level)];
    return { checks, total: checks.filter(Boolean).length };
  }

  /* ---------- Đi dây ---------- */
  const DX = 124, DY = 84;

  function layout(level) {
    const nodes = {};
    level.inputs.forEach((inp, i) => {
      nodes[inp.id] = { id: inp.id, kind: 'in', x: 0, y: (inp.r == null ? i : inp.r) * DY, label: inp.label || inp.id };
    });
    let maxC = 0;
    level.nodes.forEach(n => {
      maxC = Math.max(maxC, n.c);
      nodes[n.id] = { id: n.id, kind: n.g === '?' ? 'slot' : 'gate', gate: n.g, arity: n.in.length, x: n.c * DX, y: n.r * DY };
    });
    level.outs.forEach(o => {
      nodes[o.id] = { id: o.id, kind: 'out', x: (maxC + 1) * DX, y: o.r * DY, label: o.label || o.id };
    });

    // Gom các đầu dây theo nguồn (một nguồn = một "net")
    const nets = {};
    const addEdge = (from, to, dx, dy) => {
      (nets[from] = nets[from] || []).push({ from, to, dx, dy });
    };
    level.nodes.forEach(n => {
      const p = nodes[n.id];
      n.in.forEach((src, k) => {
        const two = n.in.length === 2;
        addEdge(src, n.id, p.x - 12, p.y + (two ? (k ? 11 : -11) : 0)); // đầu dây chui dưới thân cổng
      });
    });
    level.outs.forEach(o => addEdge(o.from, o.id, nodes[o.id].x - 10, nodes[o.id].y));

    // Mỗi nguồn cần đoạn dọc được một "làn" riêng trong cột của nó để không chồng dây
    const laneCount = {};
    const order = Object.keys(nets).sort((a, b) => nodes[a].x - nodes[b].x || nodes[a].y - nodes[b].y);
    const wires = [], dots = [], labels = [];
    for (const src of order) {
      const s = nodes[src];
      const edges = nets[src];
      const sx = s.x + 12, sy = s.y;
      let midX = null;
      if (edges.some(e => e.dy !== sy)) {
        const lane = laneCount[s.x] || 0;
        laneCount[s.x] = lane + 1;
        midX = s.x + 46 + lane * 12;
      }
      edges.forEach(e => {
        const pts = e.dy === sy
          ? [[sx, sy], [e.dx, e.dy]]
          : [[sx, sy], [midX, sy], [midX, e.dy], [e.dx, e.dy]];
        wires.push({ from: src, to: e.to, pts });
      });
      labels.push({ from: src, x: s.x + 34, y: sy - 7 });
      if (midX != null) {
        const ys = [sy, ...edges.map(e => e.dy)];
        const lo = Math.min(...ys), hi = Math.max(...ys);
        [...new Set(ys)].forEach(y => {
          // Chấm nối khi có từ 3 nhánh gặp nhau: lên, xuống, trái (về nguồn), phải (tới đích)
          const n = (lo < y) + (hi > y) + (y === sy ? 1 : 0) + (edges.some(e => e.dy === y) ? 1 : 0);
          if (n >= 3) dots.push({ from: src, x: midX, y });
        });
      }
    }

    const all = Object.values(nodes);
    const box = {
      minX: Math.min(...all.map(n => n.x)) - 56,
      maxX: Math.max(...all.map(n => n.x)) + 56,
      minY: Math.min(...all.map(n => n.y)) - 44,
      maxY: Math.max(...all.map(n => n.y)) + 44,
    };
    return { nodes, wires, dots, labels, box };
  }

  return { GATES, DX, DY, slots, evaluate, combos, table, targetTable, isSolved, solutions, par, stars, layout };
});
