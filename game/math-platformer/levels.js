/* =========================================================
   MATH JUMP ADVENTURE — LEVEL GENERATOR
   ---------------------------------------------------------
   Core idea: the fox carries a number. Each section of a
   level has 1–3 forks; every fork offers two operation orbs
   (e.g. "+3" on the low road, "×2" on the high road). The
   player may take exactly one orb per fork. At the end of the
   section a door only opens for the exact target number.

   Levels are generated from a fixed seed, so level 2-3 is the
   same for everyone, and every level is guaranteed solvable:
   the target is computed from a real route, and only targets
   reachable by exactly ONE route are used (no lucky guesses).
   ========================================================= */

(function () {
  'use strict';

  const GROUND_Y = 440;
  const LEVELS_PER_WORLD = 6;

  const OPS = {
    '+': (v, n) => v + n,
    '−': (v, n) => v - n,
    '×': (v, n) => v * n,
    '÷': (v, n) => (v % n === 0 ? v / n : NaN),
  };

  const WORLDS = [
    {
      name: 'Đồng Cỏ',
      emoji: '🌿',
      desc: 'Phép cộng và trừ',
      ops: ['+', '−'],
      ranges: { '+': [1, 9], '−': [1, 9] },
      startPool: [3, 4, 5, 6, 7, 8, 9, 10, 12],
      max: 40,
      gap: [70, 105],
      challenges: ['gap', 'spikes', 'steps'],
      theme: {
        sky: ['#9ddcff', '#e6f7ff'],
        far: '#b9e3a8', near: '#8fcf7c',
        top: '#5bbf48', dirt: '#a06b3f', dirtDark: '#87572f',
        plat: '#c98b4f', platTop: '#6fd05a',
      },
    },
    {
      name: 'Rừng Thông',
      emoji: '🌲',
      desc: 'Thêm phép nhân',
      ops: ['+', '−', '×'],
      ranges: { '+': [2, 15], '−': [2, 15], '×': [2, 4] },
      startPool: [2, 3, 4, 5, 6, 8, 10],
      max: 120,
      gap: [90, 125],
      challenges: ['gap', 'spikes', 'steps', 'high'],
      theme: {
        sky: ['#7cc4e8', '#dff3e4'],
        far: '#6fae84', near: '#4f9466',
        top: '#3f9f4f', dirt: '#6d4c35', dirtDark: '#573b28',
        plat: '#8a5a3b', platTop: '#4fb35e',
      },
    },
    {
      name: 'Hang Pha Lê',
      emoji: '💎',
      desc: 'Nhân, chia và bệ di động',
      ops: ['×', '÷', '+', '−'],
      ranges: { '×': [2, 5], '÷': [2, 5], '+': [2, 20], '−': [2, 20] },
      startPool: [12, 18, 20, 24, 30, 36, 40, 48, 60, 72],
      max: 200,
      gap: [100, 135],
      challenges: ['gap', 'spikes', 'steps', 'high', 'mover'],
      theme: {
        sky: ['#2b2f5e', '#5b4b8a'],
        far: '#3d3a73', near: '#4b4589',
        top: '#8fd3ff', dirt: '#3a3463', dirtDark: '#2d2850',
        plat: '#5c548f', platTop: '#b69cff',
        dark: true,
      },
    },
    {
      name: 'Núi Lửa',
      emoji: '🌋',
      desc: 'Cả bốn phép tính',
      ops: ['+', '−', '×', '÷'],
      ranges: { '+': [5, 30], '−': [5, 30], '×': [2, 6], '÷': [2, 6] },
      startPool: [12, 24, 36, 48, 60, 72, 84, 96],
      max: 300,
      gap: [110, 145],
      challenges: ['gap', 'spikes', 'high', 'mover', 'spikeGap'],
      theme: {
        sky: ['#3b1d2e', '#b4472c'],
        far: '#5a2a2a', near: '#6e2f25',
        top: '#ff8a3d', dirt: '#3b2626', dirtDark: '#2a1a1a',
        plat: '#5a3a35', platTop: '#ffb357',
        dark: true,
      },
    },
  ];

  /* ---------- Seeded RNG ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

  /* ---------- Math puzzle for one section ---------- */
  function validStep(op, n, v, max) {
    const r = OPS[op](v, n);
    return Number.isInteger(r) && r >= 0 && r <= max && r !== v;
  }

  function generateSectionMath(rng, world, startVal, forks) {
    for (let attempt = 0; attempt < 400; attempt++) {
      let reach = [{ v: startVal, path: [] }];
      const pairs = [];
      let ok = true;

      for (let f = 0; f < forks; f++) {
        const cands = [];
        world.ops.forEach(op => {
          const [a, b] = world.ranges[op];
          for (let n = a; n <= b; n++) {
            if (reach.every(r => validStep(op, n, r.v, world.max))) cands.push({ op, n });
          }
        });
        if (cands.length < 2) { ok = false; break; }

        // Pick an operation type first so rarer ops (×, ÷) show up often.
        const opsAvail = [...new Set(cands.map(c => c.op))];
        const op1 = pick(rng, opsAvail);
        const c1 = pick(rng, cands.filter(c => c.op === op1));
        const differs = c => reach.every(r => OPS[c.op](r.v, c.n) !== OPS[c1.op](r.v, c1.n));
        let c2opts = cands.filter(c => c.op !== c1.op && differs(c));
        if (!c2opts.length) c2opts = cands.filter(c => c.n !== c1.n && differs(c));
        if (!c2opts.length) { ok = false; break; }
        const c2 = pick(rng, c2opts);

        const pair = [c1, c2];
        pairs.push(pair);
        reach = reach.flatMap(r => pair.map((c, k) => ({
          v: OPS[c.op](r.v, c.n),
          path: r.path.concat(k),
        })));
      }
      if (!ok) continue;

      const counts = {};
      reach.forEach(r => { counts[r.v] = (counts[r.v] || 0) + 1; });
      const unique = reach.filter(r => counts[r.v] === 1 && r.v !== startVal);
      if (!unique.length) continue;

      const sol = pick(rng, unique);
      return { pairs, target: sol.v, solution: sol.path };
    }

    // Fallback (should practically never happen): simple additions.
    const pairs = [];
    let v = startVal;
    for (let f = 0; f < forks; f++) {
      pairs.push([{ op: '+', n: 1 }, { op: '+', n: 2 }]);
      v += 1;
    }
    return { pairs, target: v, solution: new Array(forks).fill(0) };
  }

  /* ---------- Geometry ---------- */
  function buildLevel(worldIndex, levelIndex) {
    const world = WORLDS[worldIndex];
    const rng = mulberry32((worldIndex * 97 + levelIndex) * 7919 + 1301);
    const G = GROUND_Y;

    const L = {
      id: worldIndex * LEVELS_PER_WORLD + levelIndex,
      worldIndex,
      levelIndex,
      code: `${worldIndex + 1}-${levelIndex + 1}`,
      world,
      solids: [],
      movers: [],
      spikes: [],
      orbs: [],
      barriers: [],
      doors: [],
      signs: [],
      sections: [],
      width: 0,
    };

    let x = 0;
    const ground = len => {
      // Merge with the previous ground piece when they touch (no visible seams).
      const prev = L.solids[L.solids.length - 1];
      if (prev && prev.kind === 'ground' && prev.x + prev.w === x) prev.w += len;
      else L.solids.push({ x, y: G, w: len, h: 160, kind: 'ground' });
      x += len;
    };
    const plat = (px, py, w) => L.solids.push({ x: px, y: py, w, h: 18, kind: 'plat', oneWay: true });
    const spike = (sx, w) => L.spikes.push({ x: sx, y: G - 22, w, h: 22 });

    const challenge = type => {
      const [gMin, gMax] = world.gap;
      switch (type) {
        case 'gap': {
          ground(150);
          x += randInt(rng, gMin, gMax);
          ground(150);
          break;
        }
        case 'spikes': {
          const len = 320;
          ground(len);
          const w = 16 * randInt(rng, 3, 4);
          spike(x - len + randInt(rng, 110, 170), w);
          break;
        }
        case 'steps': {
          ground(100);
          const up = rng() < 0.5;
          plat(x + 50, G - (up ? 90 : 120), 80);
          plat(x + 165, G - (up ? 150 : 70), 80);
          x += 265;
          ground(150);
          break;
        }
        case 'high': {
          ground(90);
          plat(x + 40, G - 100, 90);
          plat(x + 180, G - 175, 80);
          x += 320;
          ground(150);
          break;
        }
        case 'mover': {
          ground(100);
          const span = 300;
          L.movers.push({
            x0: x + span / 2 - 45, y: G - 20, w: 90, h: 18,
            range: 85, speed: 1.5 + rng() * 0.5, phase: rng() * Math.PI * 2,
            x: x + span / 2 - 45, dx: 0,
          });
          x += span;
          ground(130);
          break;
        }
        case 'spikeGap': {
          ground(220);
          spike(x - 140, 48);
          x += randInt(rng, gMin - 10, gMax - 10);
          ground(150);
          break;
        }
      }
    };

    const fork = (pair, sectionIndex, forkIndex) => {
      const start = x;
      ground(640);
      const lowIdx = rng() < 0.5 ? 0 : 1;
      const fid = `${sectionIndex}-${forkIndex}`;

      plat(start + 150, G - 105, 100);
      plat(start + 270, G - 195, 140);

      [0, 1].forEach(k => {
        const c = pair[k];
        const low = k === lowIdx;
        L.orbs.push({
          x: low ? start + 330 : start + 340,
          y: low ? G - 34 : G - 230,
          r: 21,
          op: c.op, n: c.n,
          fork: fid, choice: k, section: sectionIndex,
          taken: false, disabled: false,
        });
      });

      L.barriers.push({ x: start + 570, y: 0, w: 18, h: G, fork: fid, section: sectionIndex, open: false });
    };

    // ----- Level shape by world & level -----
    const sectionCount = levelIndex < 2 ? 2 : 3;
    const forksFor = s => {
      if (worldIndex === 0) return levelIndex < 2 ? 1 : 2;
      if (worldIndex === 3) return levelIndex >= 3 && s === sectionCount - 1 ? 3 : 2;
      return levelIndex >= 4 && s === sectionCount - 1 ? 3 : 2;
    };
    const challengesBetween = levelIndex >= 3 ? 2 : 1;
    const tutorial = worldIndex === 0 && levelIndex === 0;

    let value = pick(rng, world.startPool);

    for (let s = 0; s < sectionCount; s++) {
      const forks = forksFor(s);
      const math = generateSectionMath(rng, world, value, forks);
      const spawnX = s === 0 ? 70 : x + 20;

      ground(s === 0 ? 240 : 160);
      if (tutorial && s === 0) {
        L.signs.push({
          x: 150,
          text: '← →  chạy  ·  Space  nhảy',
          touchText: '◀\uFE0E ▶\uFE0E  chạy  ·  ⤒  nhảy (giữ: cao)',
        });
      }

      for (let f = 0; f < forks; f++) {
        for (let c = 0; c < challengesBetween; c++) challenge(pick(rng, world.challenges));
        if (tutorial && s === 0 && f === 0) {
          ground(160);
          L.signs.push({ x: x - 90, text: 'Chạm 1 quả cầu để đổi số' });
        }
        fork(math.pairs[f], s, f);
      }

      challenge(pick(rng, world.challenges));
      ground(320);
      const last = s === sectionCount - 1;
      const door = { x: x - 170, y: G - 124, w: 66, h: 124, target: math.target, section: s, open: false, final: last, flash: 0 };
      L.doors.push(door);
      if (tutorial && s === 0) {
        L.signs.push({ x: door.x - 190, text: 'Mang ĐÚNG số tới cửa 🎯' });
      }

      L.sections.push({
        index: s,
        spawnX,
        startVal: value,
        target: math.target,
        forks,
        solution: math.solution,
        door,
      });
      value = math.target;
    }

    ground(360);
    L.width = x;
    return L;
  }

  window.MathLevels = {
    GROUND_Y,
    LEVELS_PER_WORLD,
    WORLDS,
    OPS,
    TOTAL: WORLDS.length * LEVELS_PER_WORLD,
    build(id) {
      const w = Math.floor(id / LEVELS_PER_WORLD);
      return buildLevel(w, id % LEVELS_PER_WORLD);
    },
  };
})();
