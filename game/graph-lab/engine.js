/* =========================================================
   GRAPH LAB — ENGINE
   Thuật toán đồ thị, luật chơi của từng dạng bài, chấm sao và
   hình học bản vẽ. Không đụng DOM: chạy được cả trong trình duyệt
   lẫn Node (tools/check-graph-levels.js).

   Một màn (level):
     type      'bfs' | 'dfs' | 'path' | 'mst' | 'color' | 'topo' | 'crit'
     directed  true nếu cạnh có hướng
     nodes     [{ id, x, y, d? }]      d = thời lượng (dạng 'crit')
     edges     [{ a, b, w?, t? }]      w = trọng số, t = vị trí nhãn trên cạnh (0..1)
     start, target, k, optimum, limit
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GraphEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Chỉ mục đồ thị (tính một lần cho mỗi màn) ---------- */
  function G(level) {
    if (level._g) return level._g;
    const byId = {}, out = {}, inn = {}, order = {};
    level.nodes.forEach((n, i) => { byId[n.id] = n; out[n.id] = []; inn[n.id] = []; order[n.id] = i; });
    level.edges.forEach((e, i) => {
      const w = e.w == null ? 1 : e.w;
      out[e.a].push({ to: e.b, w, i });
      inn[e.b].push({ to: e.a, w, i });
      if (!level.directed) {
        out[e.b].push({ to: e.a, w, i });
        inn[e.a].push({ to: e.b, w, i });
      }
    });
    const byOrder = (p, q) => order[p.to] - order[q.to];
    for (const id in out) { out[id].sort(byOrder); inn[id].sort(byOrder); }
    const g = { byId, out, inn, order, ids: level.nodes.map(n => n.id) };
    Object.defineProperty(level, '_g', { value: g, enumerable: false });
    return g;
  }
  const nm = (level, id) => G(level).byId[id].label || id;
  const names = (level, ids) => ids.map(id => nm(level, id)).join(', ');
  const edgeName = (level, i) => {
    const e = level.edges[i];
    return nm(level, e.a) + (level.directed ? ' → ' : '–') + nm(level, e.b);
  };
  const dur = n => (n.d == null ? 1 : n.d);

  /* =========================================================
     THUẬT TOÁN
     ========================================================= */

  /** BFS: đỉnh đang ở đầu hàng đợi và các hàng xóm chưa thăm của nó. */
  function bfsNext(level, seq) {
    const g = G(level), seen = new Set(seq);
    for (let i = 0; i < seq.length; i++) {
      const options = g.out[seq[i]].filter(e => !seen.has(e.to)).map(e => e.to);
      if (options.length) return { from: seq[i], options, queue: seq.slice(i) };
    }
    return { from: null, options: [], queue: [] };
  }

  /** DFS (thứ tự thăm trước): đỉnh trên cùng ngăn xếp còn lối đi và các lối đó. null nếu seq không hợp lệ. */
  function dfsNext(level, seq) {
    const g = G(level), seen = new Set();
    const stack = [];
    const free = v => g.out[v].filter(e => !seen.has(e.to)).map(e => e.to);
    for (const u of seq) {
      while (stack.length && !free(stack[stack.length - 1]).length) stack.pop();
      if (stack.length && !free(stack[stack.length - 1]).includes(u)) return null;
      if (!stack.length && seen.size) return null;
      stack.push(u);
      seen.add(u);
    }
    while (stack.length && !free(stack[stack.length - 1]).length) stack.pop();
    const from = stack.length ? stack[stack.length - 1] : null;
    return { from, options: from ? free(from) : [], stack };
  }

  function isValidOrder(level, seq, nextFn) {
    if (new Set(seq).size !== seq.length || seq[0] !== level.start) return false;
    for (let i = 1; i < seq.length; i++) {
      const nx = nextFn(level, seq.slice(0, i));
      if (!nx || !nx.options.includes(seq[i])) return false;
    }
    return true;
  }
  const isBfsOrder = (level, seq) => isValidOrder(level, seq, bfsNext);
  const isDfsOrder = (level, seq) => isValidOrder(level, seq, dfsNext);

  /** Các đỉnh đến được từ src. */
  function reachable(level, src) {
    const g = G(level), seen = new Set([src]), q = [src];
    while (q.length) for (const e of g.out[q.shift()]) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
    return seen;
  }

  /** Dijkstra O(V²). reverse = true: đi ngược chiều cạnh (khoảng cách TỚI src). */
  function dijkstra(level, src, reverse) {
    const g = G(level), adj = reverse ? g.inn : g.out;
    const dist = {}, prev = {}, done = {};
    g.ids.forEach(id => { dist[id] = Infinity; });
    dist[src] = 0;
    for (;;) {
      let u = null;
      for (const id of g.ids) if (!done[id] && dist[id] < Infinity && (u === null || dist[id] < dist[u])) u = id;
      if (u === null) break;
      done[u] = true;
      for (const e of adj[u]) {
        if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = u; }
      }
    }
    return { dist, prev };
  }

  function shortest(level) {
    const { dist, prev } = dijkstra(level, level.start);
    if (dist[level.target] === Infinity) return null;
    const path = [level.target];
    while (path[0] !== level.start) path.unshift(prev[path[0]]);
    return { dist: dist[level.target], path };
  }

  const edgeBetween = (level, a, b) => G(level).out[a].find(e => e.to === b) || null;

  /** Tổng trọng số của một dãy đỉnh đi liền nhau; null nếu có bước không có cạnh. */
  function pathWeight(level, seq) {
    let sum = 0;
    for (let i = 0; i + 1 < seq.length; i++) {
      const e = edgeBetween(level, seq[i], seq[i + 1]);
      if (!e) return null;
      sum += e.w;
    }
    return sum;
  }

  /** Kruskal + Union-Find. rank(i): thứ tự ưu tiên giữa các cạnh cùng trọng số (nhỏ trước). */
  function mst(level, rank) {
    const g = G(level), parent = {};
    g.ids.forEach(id => { parent[id] = id; });
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const w = i => (level.edges[i].w == null ? 1 : level.edges[i].w);
    const r = i => (rank ? rank(i) : 0);
    const idx = level.edges.map((e, i) => i).sort((p, q) => (w(p) - w(q)) || (r(p) - r(q)) || (p - q));
    const edges = [];
    let weight = 0;
    for (const i of idx) {
      const a = find(level.edges[i].a), b = find(level.edges[i].b);
      if (a !== b) { parent[a] = b; edges.push(i); weight += w(i); }
    }
    return edges.length === g.ids.length - 1 ? { weight, edges } : null;
  }

  const selWeight = (level, sel) => sel.reduce((s, i) => s + (level.edges[i].w == null ? 1 : level.edges[i].w), 0);

  /** Đường đi giữa a và b chỉ dùng các cạnh trong sel (bỏ qua hướng); null nếu không có. */
  function treePath(level, sel, a, b) {
    const adj = {};
    sel.forEach(i => {
      const e = level.edges[i];
      (adj[e.a] = adj[e.a] || []).push(e.b);
      (adj[e.b] = adj[e.b] || []).push(e.a);
    });
    const prev = { [a]: null }, q = [a];
    while (q.length) {
      const u = q.shift();
      if (u === b) {
        const path = [];
        for (let x = b; x != null; x = prev[x]) path.unshift(x);
        return path;
      }
      for (const v of adj[u] || []) if (!(v in prev)) { prev[v] = u; q.push(v); }
    }
    return null;
  }

  /** Số thành phần liên thông khi chỉ giữ các cạnh trong sel (bỏ qua hướng). */
  function components(level, sel) {
    const g = G(level), parent = {};
    g.ids.forEach(id => { parent[id] = id; });
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    let n = g.ids.length;
    sel.forEach(i => {
      const a = find(level.edges[i].a), b = find(level.edges[i].b);
      if (a !== b) { parent[a] = b; n--; }
    });
    return n;
  }
  const isConnected = level => components(level, level.edges.map((e, i) => i)) === 1;

  /** Các cạnh nối hai đỉnh cùng màu. */
  function conflicts(level, colors) {
    const bad = [];
    level.edges.forEach((e, i) => { if (colors[e.a] && colors[e.a] === colors[e.b]) bad.push(i); });
    return bad;
  }

  /** Vét cạn có quay lui: mở rộng một phép tô dở thành phép tô đủ bằng k màu; null nếu không thể. */
  function extendColoring(level, k, partial) {
    const g = G(level), col = Object.assign({}, partial);
    if (conflicts(level, col).length) return null;
    const rec = () => {
      let best = null, bestOpts = null;
      for (const id of g.ids) {
        if (col[id]) continue;
        const used = new Set(g.out[id].map(e => col[e.to]).concat(g.inn[id].map(e => col[e.to])));
        const opts = [];
        for (let c = 1; c <= k; c++) if (!used.has(c)) opts.push(c);
        if (!best || opts.length < bestOpts.length) { best = id; bestOpts = opts; }
      }
      if (!best) return true;
      for (const c of bestOpts) { col[best] = c; if (rec()) return true; }
      delete col[best];
      return false;
    };
    return rec() ? col : null;
  }

  /** Sắc số χ(G): số màu nhỏ nhất, tìm bằng vét cạn k = 1, 2, … */
  function chromatic(level) {
    for (let k = 1; k <= level.nodes.length; k++) if (extendColoring(level, k, {})) return k;
    return level.nodes.length;
  }

  /** Các đỉnh chưa xếp mà mọi tiền đề đã xếp. */
  function topoReady(level, seq) {
    const g = G(level), done = new Set(seq);
    return g.ids.filter(id => !done.has(id) && g.inn[id].every(e => done.has(e.to)));
  }

  /** Thuật toán Kahn; null nếu đồ thị có chu trình. */
  function topoOrder(level) {
    const seq = [];
    for (;;) {
      const ready = topoReady(level, seq);
      if (!ready.length) break;
      seq.push(ready[0]);
    }
    return seq.length === level.nodes.length ? seq : null;
  }
  const isDag = level => !!level.directed && topoOrder(level) !== null;

  function isTopoOrder(level, seq) {
    if (seq.length !== level.nodes.length || new Set(seq).size !== seq.length) return false;
    const pos = {};
    seq.forEach((id, i) => { pos[id] = i; });
    return level.edges.every(e => pos[e.a] < pos[e.b]);
  }

  /** Đường dài nhất trong DAG theo tổng thời lượng đỉnh (quy hoạch động theo thứ tự topo ngược). */
  function longest(level) {
    const g = G(level), order = topoOrder(level);
    if (!order) return null;
    const from = {}, next = {};
    for (let i = order.length - 1; i >= 0; i--) {
      const v = order[i];
      let best = 0, arg = null;
      for (const e of g.out[v]) if (from[e.to] > best) { best = from[e.to]; arg = e.to; }
      from[v] = dur(g.byId[v]) + best;
      next[v] = arg;
    }
    let s = order[0];
    for (const v of order) if (from[v] > from[s]) s = v;
    const path = [];
    for (let v = s; v != null; v = next[v]) path.push(v);
    return { length: from[s], path, from };
  }
  const seqDuration = (level, seq) => seq.reduce((s, id) => s + dur(G(level).byId[id]), 0);

  /** Giá trị tối ưu của màn, theo dạng bài. */
  function optimum(level) {
    switch (level.type) {
      case 'path': { const r = shortest(level); return r ? r.dist : null; }
      case 'mst': { const r = mst(level); return r ? r.weight : null; }
      case 'color': return chromatic(level);
      case 'crit': { const r = longest(level); return r ? r.length : null; }
      default: return level.nodes.length;
    }
  }

  /* =========================================================
     LUẬT CHƠI
     Trạng thái: seq (dãy đỉnh), via (cạnh dẫn tới từng đỉnh trong seq),
     sel (cạnh đã chọn), colors, hist (thứ tự tô), floor / locked (phần do
     gợi ý đặt, không lùi được), errors (số lần sai + sửa), hints, won.
     ========================================================= */
  function init(level) {
    const s = { seq: [], via: [], sel: [], colors: {}, hist: [], floor: 0, locked: [], errors: 0, hints: 0, won: false };
    if (level.type === 'bfs' || level.type === 'dfs' || level.type === 'path') {
      s.seq.push(level.start);
      s.via.push(null);
      s.floor = 1;
    }
    return s;
  }

  const info = msg => ({ ok: false, kind: 'info', msg });
  const bad = (s, msg, extra) => { s.errors++; return Object.assign({ ok: false, kind: 'reject', msg }, extra); };

  function seqNext(level, seq) {
    if (level.type === 'bfs') return bfsNext(level, seq);
    if (level.type === 'dfs') return dfsNext(level, seq);
    return { from: null, options: topoReady(level, seq) };
  }

  function push(level, s, id, via) {
    s.seq.push(id);
    s.via.push(via == null ? null : via);
  }

  function undo(level, s) {
    if (s.won) return info('Màn đã giải xong.');
    if (level.type === 'mst') {
      for (let k = s.sel.length - 1; k >= 0; k--) {
        if (s.locked.includes(s.sel[k])) continue;
        const i = s.sel.splice(k, 1)[0];
        s.errors++;
        return { ok: true, kind: 'remove', edge: i, msg: `Đã bỏ cạnh ${edgeName(level, i)}.` };
      }
      return info('Không còn cạnh nào để bỏ.');
    }
    if (level.type === 'color') {
      for (let k = s.hist.length - 1; k >= 0; k--) {
        if (s.locked.includes(s.hist[k])) continue;
        const id = s.hist.splice(k, 1)[0];
        delete s.colors[id];
        s.errors++;
        return { ok: true, kind: 'remove', node: id, msg: `Đã xoá màu của ${nm(level, id)}.` };
      }
      return info('Không còn đỉnh nào để xoá màu.');
    }
    if (s.seq.length <= s.floor) return info('Không còn bước nào để lùi.');
    const id = s.seq.pop();
    s.via.pop();
    s.errors++;
    return { ok: true, kind: 'remove', node: id, msg: `Đã lùi một bước, bỏ ${nm(level, id)}.` };
  }

  /* ---------- Chương I & V: bấm đỉnh theo thứ tự ---------- */
  function actOrder(level, s, id) {
    const g = G(level), name = nm(level, id);
    const at = s.seq.indexOf(id);
    if (at >= 0) {
      if (at === s.seq.length - 1 && at >= s.floor) return undo(level, s);
      return info(level.type === 'topo' ? `${name} đã được xếp rồi.` : `${name} đã được thăm rồi.`);
    }
    const nx = seqNext(level, s.seq);
    if (!nx.options.includes(id)) {
      if (level.type === 'topo') {
        const wait = g.inn[id].map(e => e.to).filter(p => !s.seq.includes(p));
        return bad(s, `Chưa làm được ${name}: còn chờ ${names(level, wait)}.`, { node: id });
      }
      const touches = g.inn[id].some(e => s.seq.includes(e.to));
      if (!touches) {
        return bad(s, level.directed
          ? `Chưa có cung nào đi từ đỉnh đã thăm tới ${name}.`
          : `${name} chưa kề đỉnh nào đã thăm — phép duyệt chỉ lan sang hàng xóm.`, { node: id });
      }
      if (level.type === 'bfs') {
        return bad(s, `Chưa tới lượt ${name}: đầu hàng đợi là ${nm(level, nx.from)}, phải thăm hết hàng xóm của nó (${names(level, nx.options)}) trước.`, { node: id });
      }
      return bad(s, `DFS đang đứng ở ${nm(level, nx.from)} và còn lối đi sâu tiếp (${names(level, nx.options)}) — đi hết đã rồi mới quay lui về ${name}.`, { node: id });
    }
    const e = nx.from ? edgeBetween(level, nx.from, id) : null;
    push(level, s, id, e ? e.i : null);
    s.won = s.seq.length === level.nodes.length;
    return { ok: true, kind: 'add', node: id, won: s.won };
  }

  /* ---------- Chương II & dạng đường găng: dựng một đường đi ---------- */
  const isCrit = level => level.type === 'crit';
  const total = (level, s) => (isCrit(level) ? seqDuration(level, s.seq) : pathWeight(level, s.seq));

  function actPath(level, s, id) {
    const g = G(level), name = nm(level, id);
    const at = s.seq.indexOf(id);
    if (at >= 0) {
      if (at === s.seq.length - 1) {
        if (at >= s.floor) return undo(level, s);
        return info(at === 0 && !isCrit(level) ? `${name} là điểm xuất phát.` : `${name} do gợi ý đặt, không bỏ được.`);
      }
      if (at + 1 < s.floor) return info('Đoạn đầu do gợi ý đặt, không lùi qua được.');
      s.seq.length = at + 1;
      s.via.length = at + 1;
      s.errors++;
      return { ok: true, kind: 'remove', node: id, msg: `Đã lùi về ${name}.` };
    }
    if (!s.seq.length) {
      if (g.inn[id].length) {
        return bad(s, `${name} còn phụ thuộc ${names(level, g.inn[id].map(e => e.to))} — chuỗi dài nhất phải bắt đầu từ một việc không chờ ai.`, { node: id });
      }
      push(level, s, id, null);
      s.won = total(level, s) === level.optimum;
      return { ok: true, kind: 'add', node: id, won: s.won };
    }
    const last = s.seq[s.seq.length - 1];
    if (!isCrit(level) && last === level.target) {
      return info(`Đã tới ${nm(level, last)}. Lùi lại (bấm một đỉnh phía trước) để thử lộ trình khác.`);
    }
    const e = edgeBetween(level, last, id);
    if (!e) {
      const back = level.directed && edgeBetween(level, id, last);
      return bad(s, back
        ? `Cung này chỉ đi một chiều ${name} → ${nm(level, last)}, không đi ngược được.`
        : `${name} không nối trực tiếp với ${nm(level, last)}.`, { node: id });
    }
    push(level, s, id, e.i);
    const sum = total(level, s);
    s.won = sum === level.optimum && (isCrit(level) || id === level.target);
    if (s.won) return { ok: true, kind: 'add', node: id, won: true };
    if (!isCrit(level) && id === level.target) {
      return { ok: true, kind: 'warn', node: id, msg: `Tới ${name} với tổng ${sum} — vẫn còn lộ trình ngắn hơn. Lùi lại và thử nhánh khác.` };
    }
    if (isCrit(level) && !g.out[id].length) {
      return { ok: true, kind: 'warn', node: id, msg: `Chuỗi này kết thúc với tổng ${sum} — vẫn còn chuỗi dài hơn. Lùi lại và thử nhánh khác.` };
    }
    return { ok: true, kind: 'add', node: id };
  }

  function actPathEdge(level, s, i) {
    const e = level.edges[i];
    if (!s.seq.length) return info('Hãy bấm vào việc mở đầu chuỗi trước.');
    const last = s.seq[s.seq.length - 1];
    if (last === e.a) return actPath(level, s, e.b);
    if (last === e.b && !level.directed) return actPath(level, s, e.a);
    if (last === e.b) return bad(s, `Cung ${edgeName(level, i)} chỉ đi một chiều, không đi ngược được.`, { edge: i });
    return bad(s, `Cạnh ${edgeName(level, i)} không xuất phát từ ${nm(level, last)}, nơi lộ trình đang dừng.`, { edge: i });
  }

  /* ---------- Chương III: chọn cạnh cho cây khung ---------- */
  function actMst(level, s, i) {
    const at = s.sel.indexOf(i);
    if (at >= 0) {
      if (s.locked.includes(i)) return info(`Cạnh ${edgeName(level, i)} do gợi ý chọn, không bỏ được.`);
      s.sel.splice(at, 1);
      s.errors++;
      return { ok: true, kind: 'remove', edge: i };
    }
    const e = level.edges[i];
    const loop = treePath(level, s.sel, e.a, e.b);
    if (loop) {
      return bad(s, `Cạnh ${edgeName(level, i)} khép kín chu trình ${loop.map(id => nm(level, id)).join('–')}–${nm(level, loop[0])}: cây thì không có chu trình.`, { edge: i });
    }
    s.sel.push(i);
    if (s.sel.length === level.nodes.length - 1) {
      const w = selWeight(level, s.sel);
      if (w === level.optimum) { s.won = true; return { ok: true, kind: 'add', edge: i, won: true }; }
      return { ok: true, kind: 'warn', edge: i, msg: `Đã thành cây khung với tổng ${w}, nhưng chưa nhỏ nhất. Thử đổi một cạnh nặng lấy cạnh nhẹ hơn.` };
    }
    return { ok: true, kind: 'add', edge: i };
  }

  /* ---------- Chương IV: tô màu ---------- */
  function actColor(level, s, id, c) {
    const g = G(level), name = nm(level, id);
    if (s.locked.includes(id)) return info(`${name} do gợi ý tô, không đổi được.`);
    const cur = s.colors[id] || 0;
    if (!c || c === cur) {
      if (!cur) return info('Chọn một màu rồi bấm vào đỉnh.');
      delete s.colors[id];
      s.hist.splice(s.hist.indexOf(id), 1);
      s.errors++;
      return { ok: true, kind: 'remove', node: id };
    }
    if (c > level.k) return info(`Màn này chỉ được dùng ${level.k} màu.`);
    const clash = g.out[id].map(e => e.to).filter(v => s.colors[v] === c);
    if (clash.length) {
      return bad(s, `${name} kề ${names(level, clash)} — ${clash.length > 1 ? 'các đỉnh đó' : 'đỉnh đó'} đã mang màu ${c}.`, { node: id });
    }
    if (cur) { s.hist.splice(s.hist.indexOf(id), 1); s.errors++; }
    s.colors[id] = c;
    s.hist.push(id);
    s.won = s.hist.length === level.nodes.length;
    return { ok: true, kind: 'add', node: id, won: s.won };
  }

  /** Một thao tác của người chơi: { t: 'node', id, c? } | { t: 'edge', i } | { t: 'undo' }. */
  function act(level, s, a) {
    if (s.won) return info('Màn đã giải xong.');
    if (a.t === 'undo') return undo(level, s);
    const type = level.type;
    if (a.t === 'node') {
      if (type === 'mst') return info('Ở chương này hãy bấm vào các cạnh.');
      if (type === 'color') return actColor(level, s, a.id, a.c);
      if (type === 'path' || type === 'crit') return actPath(level, s, a.id);
      return actOrder(level, s, a.id);
    }
    if (a.t === 'edge') {
      if (type === 'mst') return actMst(level, s, a.i);
      if (type === 'path' || type === 'crit') return actPathEdge(level, s, a.i);
      return info('Ở màn này hãy bấm vào các đỉnh.');
    }
    return info('');
  }

  /* ---------- Gợi ý: thực hiện đúng một bước chắc chắn đúng ---------- */
  function hint(level, s) {
    if (s.won) return info('Màn đã giải xong.');
    const g = G(level), type = level.type;
    s.hints++;
    const done = r => Object.assign({ ok: true, kind: 'hint', won: s.won }, r);

    if (type === 'bfs' || type === 'dfs' || type === 'topo') {
      const nx = seqNext(level, s.seq);
      const id = nx.options[0];
      const e = nx.from ? edgeBetween(level, nx.from, id) : null;
      push(level, s, id, e ? e.i : null);
      s.floor = s.seq.length;
      s.won = s.seq.length === level.nodes.length;
      const why = type === 'bfs' ? `hàng xóm chưa thăm của ${nm(level, nx.from)}, đỉnh đang ở đầu hàng đợi`
        : type === 'dfs' ? `lối đi sâu tiếp từ ${nm(level, nx.from)}, đỉnh trên cùng ngăn xếp`
          : 'việc không còn chờ tiền đề nào';
      return done({ node: id, msg: `Gợi ý: bước tiếp là ${nm(level, id)} — ${why}.` });
    }

    if (type === 'path' || type === 'crit') {
      const crit = type === 'crit';
      // rest[v]: phần tối ưu còn lại nếu lộ trình đang đứng ở v (đã tính cả v với dạng 'crit')
      const rest = crit ? longest(level).from : dijkstra(level, level.target, true).dist;
      let keep = -1, sum = 0;
      for (let i = 0; i < s.seq.length; i++) {
        if (i > 0 && !crit) sum += level.edges[s.via[i]].w == null ? 1 : level.edges[s.via[i]].w;
        if (sum + rest[s.seq[i]] === level.optimum) keep = i; else break;
        if (crit) sum += dur(g.byId[s.seq[i]]);
      }
      if (keep < s.seq.length - 1) {
        const dropped = s.seq[keep + 1];
        s.seq.length = keep + 1;
        s.via.length = keep + 1;
        return done({ node: keep >= 0 ? s.seq[keep] : dropped,
          msg: `Gợi ý: nhánh qua ${nm(level, dropped)} không nằm trên lộ trình tối ưu — đã lùi lại.` });
      }
      let id, via = null;
      if (!s.seq.length) {
        id = g.ids.find(v => !g.inn[v].length && rest[v] === level.optimum);
      } else {
        const last = s.seq[s.seq.length - 1];
        const e = g.out[last].find(x => !s.seq.includes(x.to) &&
          (crit ? rest[x.to] + dur(g.byId[last]) === rest[last] : x.w + rest[x.to] === rest[last]));
        id = e.to;
        via = e.i;
      }
      push(level, s, id, via);
      s.floor = s.seq.length;
      s.won = total(level, s) === level.optimum && (crit || id === level.target);
      return done({ node: id, msg: `Gợi ý: đi tiếp qua ${nm(level, id)}.` });
    }

    if (type === 'mst') {
      // Ưu tiên cạnh đã khoá, rồi cạnh đang chọn, khi trọng số bằng nhau
      const best = mst(level, i => (s.locked.includes(i) ? 0 : s.sel.includes(i) ? 1 : 2));
      const wrong = s.sel.find(i => !best.edges.includes(i));
      if (wrong != null) {
        s.sel.splice(s.sel.indexOf(wrong), 1);
        return done({ edge: wrong, msg: `Gợi ý: bỏ cạnh ${edgeName(level, wrong)} — có cạnh nhẹ hơn nối được hai phía của nó.` });
      }
      const i = best.edges.find(x => !s.sel.includes(x));
      s.sel.push(i);
      s.locked.push(i);
      s.won = s.sel.length === level.nodes.length - 1 && selWeight(level, s.sel) === level.optimum;
      return done({ edge: i, msg: `Gợi ý: chọn cạnh ${edgeName(level, i)} — cạnh nhẹ nhất còn nối được hai mảnh rời.` });
    }

    // color
    const full = extendColoring(level, level.k, s.colors);
    if (!full) {
      for (let k = s.hist.length - 1; k >= 0; k--) {
        if (s.locked.includes(s.hist[k])) continue;
        const id = s.hist.splice(k, 1)[0];
        delete s.colors[id];
        return done({ node: id, msg: `Gợi ý: cách tô hiện tại đi vào ngõ cụt — đã xoá màu của ${nm(level, id)}.` });
      }
    }
    let pick = null, most = -1;
    for (const id of g.ids) {
      if (s.colors[id]) continue;
      const n = new Set(g.out[id].map(e => s.colors[e.to]).filter(Boolean)).size;
      if (n > most) { most = n; pick = id; }
    }
    s.colors[pick] = full[pick];
    s.hist.push(pick);
    s.locked.push(pick);
    s.won = s.hist.length === level.nodes.length;
    return done({ node: pick, msg: `Gợi ý: tô ${nm(level, pick)} màu ${full[pick]}.` });
  }

  /** Lời giải mẫu dưới dạng dãy thao tác (dùng cho bộ kiểm tra). */
  function solve(level) {
    const node = id => ({ t: 'node', id });
    switch (level.type) {
      case 'bfs': case 'dfs': {
        const seq = [level.start];
        for (;;) {
          const nx = seqNext(level, seq);
          if (!nx.options.length) break;
          seq.push(nx.options[0]);
        }
        return seq.slice(1).map(node);
      }
      case 'topo': return (topoOrder(level) || []).map(node);
      case 'path': { const r = shortest(level); return r ? r.path.slice(1).map(node) : []; }
      case 'crit': { const r = longest(level); return r ? r.path.map(node) : []; }
      case 'mst': { const r = mst(level); return r ? r.edges.map(i => ({ t: 'edge', i })) : []; }
      case 'color': {
        const col = extendColoring(level, level.k, {}) || {};
        return Object.keys(col).map(id => ({ t: 'node', id, c: col[id] }));
      }
      default: return [];
    }
  }

  /** Ba sao: giải được · không dùng gợi ý · số lần sai/sửa trong mức cho phép. */
  function stars(level, s) {
    const checks = [true, s.hints === 0, s.errors <= level.limit];
    return { checks, total: checks.filter(Boolean).length };
  }

  /* =========================================================
     HÌNH HỌC BẢN VẼ
     ========================================================= */
  const R = 19;                 // bán kính đỉnh tròn
  const VIEW_W = 430;           // bề rộng khung vẽ chung cho mọi màn

  function nodeBox(level, n) {
    if (level.shape === 'pill') return { hw: level.type === 'crit' ? 44 : 40, hh: 17, round: false };
    return { hw: R, hh: R, round: true };
  }

  /** Điểm trên mép của đỉnh n, nhìn về phía (tx, ty), lùi ra ngoài thêm gap. */
  function rim(level, n, tx, ty, gap) {
    const b = nodeBox(level, n);
    const dx = tx - n.x, dy = ty - n.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const t = b.round ? R + gap : Math.min((b.hw + gap) / Math.abs(ux || 1e-9), (b.hh + gap) / Math.abs(uy || 1e-9));
    return [n.x + ux * t, n.y + uy * t];
  }

  function layout(level) {
    const g = G(level);
    const nodes = {};
    level.nodes.forEach(n => { nodes[n.id] = Object.assign({ id: n.id, x: n.x, y: n.y, label: n.label || n.id, d: n.d }, nodeBox(level, n)); });
    const edges = level.edges.map((e, i) => {
      const a = g.byId[e.a], b = g.byId[e.b];
      const [x1, y1] = rim(level, a, b.x, b.y, 1);
      const [x2, y2] = rim(level, b, a.x, a.y, level.directed ? 4 : 1);
      const t = e.t == null ? 0.5 : e.t;
      return {
        i, a: e.a, b: e.b, w: e.w, x1, y1, x2, y2,
        lx: x1 + (x2 - x1) * t, ly: y1 + (y2 - y1) * t,
        angle: Math.atan2(y2 - y1, x2 - x1),
      };
    });
    const all = Object.values(nodes);
    const pad = 26;
    let minX = Math.min(...all.map(n => n.x - n.hw)) - pad, maxX = Math.max(...all.map(n => n.x + n.hw)) + pad;
    let minY = Math.min(...all.map(n => n.y - n.hh)) - pad, maxY = Math.max(...all.map(n => n.y + n.hh)) + pad;
    if (maxX - minX < VIEW_W) { const c = (minX + maxX) / 2; minX = c - VIEW_W / 2; maxX = c + VIEW_W / 2; }
    return { nodes, edges, box: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } };
  }

  return {
    R, VIEW_W, G, nm, edgeName, dur,
    bfsNext, dfsNext, isBfsOrder, isDfsOrder, reachable,
    dijkstra, shortest, pathWeight, edgeBetween,
    mst, selWeight, treePath, components, isConnected,
    conflicts, extendColoring, chromatic,
    topoReady, topoOrder, isDag, isTopoOrder, longest, seqDuration,
    optimum, init, act, hint, undo, solve, stars, total, seqNext,
    nodeBox, layout,
  };
});
