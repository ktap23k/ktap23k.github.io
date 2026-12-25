/* =========================================
   PIKACHU GAME LOGIC
   ========================================= */

const ANIMALS = ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🐤','🦆','🦉','🐴','🦄','🐝','🐞'];
const ANIMAL_NAMES = ['Chó','Mèo','Chuột','Hamster','Thỏ','Cáo','Gấu','Gấu trúc','Koala','Hổ','Sư tử','Bò','Heo','Ếch','Khỉ','Gà','Chim cánh cụt','Chim','Gà con','Vịt','Cú','Ngựa','Kỳ lân','Ong','Bọ rùa'];
const BOARD_W = 10;
const BOARD_H = 8;

// Thời gian mỗi level: 180s, giảm 10s/level, thấp nhất 90s (chạm sàn ở level 10)
const BASE_TIME = 180;
const TIME_STEP = 10;
const MIN_TIME = 90;
const MATCH_BONUS_TIME = 2;

const MATCH_DELAY = 220;
const NEXT_LEVEL_DELAY = 600;
const MAX_SHUFFLES = 20;

// Kiểu dồn ô sau mỗi lần nối, xoay vòng theo level
const MODES = [
  { id: 'none',    label: '⏹️ Đứng yên' },
  { id: 'down',    label: '⬇️ Dồn xuống' },
  { id: 'up',      label: '⬆️ Dồn lên' },
  { id: 'left',    label: '⬅️ Dồn trái' },
  { id: 'right',   label: '➡️ Dồn phải' },
  { id: 'centerX', label: '↔️ Dồn vào giữa (ngang)' },
  { id: 'splitX',  label: '↔️ Tách sang hai bên' },
  { id: 'centerY', label: '↕️ Dồn vào giữa (dọc)' },
  { id: 'splitY',  label: '↕️ Tách lên và xuống' }
];

let level = 1;
let score = 0;
let highScore = 0;
let startHigh = 0;
let levelTime = BASE_TIME;
let timeLeft = BASE_TIME;
let timerId = null;
let lastTick = 0;
let grid = [];
let cells = [];
let selected = null;
let remainingPairs = 0;
let focusPos = { x: 0, y: 0 };

// 'playing' | 'matching' (đang nối) | 'cleared' (chờ level mới) | 'over'
let state = 'over';
let paused = false;
// Tăng mỗi khi vào level mới, để các setTimeout của ván cũ tự huỷ
let round = 0;

const board = document.getElementById('board');
const boardWrap = document.getElementById('boardWrap');
const lineLayer = document.getElementById('lineLayer');
const particleLayer = document.getElementById('particleLayer');
const pCtx = particleLayer.getContext('2d');
const ctx = lineLayer.getContext('2d');
const levelStat = document.getElementById('levelStat');
const scoreStat = document.getElementById('scoreStat');
const highStat = document.getElementById('highStat');
const modeStat = document.getElementById('modeStat');
const timeStat = document.getElementById('timeStat');
const timeBar = document.getElementById('timeBar');
const toast = document.getElementById('toast');
const restartBtn = document.getElementById('restartBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const hintBtn = document.getElementById('hintBtn');
const pauseBtn = document.getElementById('pauseBtn');
const muteBtn = document.getElementById('muteBtn');
const pauseCover = document.getElementById('pauseCover');
const resumeBtn = document.getElementById('resumeBtn');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalOk = document.getElementById('modalOk');
const modalCancel = document.getElementById('modalCancel');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let particles = [];

/* ========== STORAGE ========== */
function readStore(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}

function loadHighScore() {
  highScore = parseInt(readStore('pikachu_highscore') || '0', 10) || 0;
  highStat.textContent = highScore;
}

function saveHighScore() {
  if (score > highScore) {
    highScore = score;
    writeStore('pikachu_highscore', highScore);
    highStat.textContent = highScore;
  }
}

/* ========== INIT ========== */
function initGame() {
  level = 1;
  score = 0;
  loadHighScore();
  startHigh = highScore;
  startLevel();
}

function levelMode(lv) {
  return MODES[(lv - 1) % MODES.length];
}

function levelDuration(lv) {
  return Math.max(MIN_TIME, BASE_TIME - (lv - 1) * TIME_STEP);
}

function startLevel() {
  round++;
  state = 'playing';
  selected = null;
  levelTime = levelDuration(level);
  timeLeft = levelTime;
  clearHint();
  clearCanvas();
  buildBoard();
  ensureSolvable();
  renderBoard();
  updateStats();
  updateControls();
  startTimer();
  showToast(`Level ${level} — ${levelMode(level).label}`, 3000);
}

// Hẹn giờ gắn với ván hiện tại: sang ván khác thì bỏ qua
function later(fn, ms) {
  const r = round;
  setTimeout(() => { if (r === round) fn(); }, ms);
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildBoard() {
  const pairs = BOARD_W * BOARD_H / 2;
  const pool = [];
  for (let i = 0; i < pairs; i++) {
    const animal = ANIMALS[i % ANIMALS.length];
    pool.push(animal, animal);
  }
  shuffleArray(pool);
  grid = [];
  for (let y = 0; y < BOARD_H; y++) {
    grid.push(pool.slice(y * BOARD_W, (y + 1) * BOARD_W));
  }
  remainingPairs = pairs;
}

/* ========== RENDER ========== */
function createCells() {
  for (let y = 0; y < BOARD_H; y++) {
    const row = [];
    for (let x = 0; x < BOARD_W; x++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.dataset.x = x;
      cell.dataset.y = y;
      cell.addEventListener('click', () => onCellClick(x, y));
      cell.addEventListener('focus', () => setFocusPos(x, y));
      board.appendChild(cell);
      row.push(cell);
    }
    cells.push(row);
  }
}

// Cập nhật tại chỗ, không tạo lại phần tử, để giữ focus của bàn phím
function renderBoard() {
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const cell = cells[y][x];
      const val = grid[y][x];
      const isSelected = !!selected && selected.x === x && selected.y === y;
      cell.className = 'pika-cell' + (val ? '' : ' empty') + (isSelected ? ' selected' : '');
      cell.textContent = val || '';
      cell.tabIndex = focusPos.x === x && focusPos.y === y ? 0 : -1;
      cell.setAttribute('aria-pressed', String(isSelected));
      const name = val ? ANIMAL_NAMES[ANIMALS.indexOf(val)] : 'Ô trống';
      cell.setAttribute('aria-label', `${name}, hàng ${y + 1}, cột ${x + 1}`);
    }
  }
}

function getCellEl(x, y) {
  return cells[y][x];
}

function setSelected(pos) {
  if (selected) {
    const old = getCellEl(selected.x, selected.y);
    old.classList.remove('selected');
    old.setAttribute('aria-pressed', 'false');
  }
  selected = pos;
  if (pos) {
    const cell = getCellEl(pos.x, pos.y);
    cell.classList.add('selected');
    cell.setAttribute('aria-pressed', 'true');
  }
}

/* ========== GAMEPLAY ========== */
function onCellClick(x, y) {
  if (state !== 'playing' || paused || !grid[y][x]) return;
  if (selected && selected.x === x && selected.y === y) {
    setSelected(null);
    return;
  }
  if (!selected || grid[selected.y][selected.x] !== grid[y][x]) {
    setSelected({ x, y });
    playSound('select');
    return;
  }
  const first = selected;
  const second = { x, y };
  const route = findPath(first, second);
  if (!route) {
    const cell = getCellEl(x, y);
    cell.classList.add('shake');
    setTimeout(() => cell.classList.remove('shake'), 250);
    playSound('invalid');
    return;
  }
  state = 'matching';
  clearHint();
  setSelected(null);
  drawPath(route);
  spawnMatchParticles(first, second);
  getCellEl(first.x, first.y).classList.add('matched');
  getCellEl(second.x, second.y).classList.add('matched');
  playSound('match');
  later(() => resolveMatch(first, second), MATCH_DELAY);
}

function resolveMatch(first, second) {
  grid[first.y][first.x] = null;
  grid[second.y][second.x] = null;
  remainingPairs--;
  const moves = applyGravity(levelMode(level).id);
  clearCanvas();
  score += 10 * level + Math.max(5, 20 - level * 2);
  timeLeft = Math.min(timeLeft + MATCH_BONUS_TIME, levelTime);
  updateStats();
  updateTimeBar();
  if (remainingPairs <= 0) {
    state = 'cleared';
    stopTimer();
    renderBoard();
    saveHighScore();
    updateControls();
    playSound('levelup');
    level++;
    later(startLevel, NEXT_LEVEL_DELAY);
    return;
  }
  state = 'playing';
  const shuffled = ensureSolvable();
  renderBoard();
  if (shuffled) showToast('🔀 Hết nước đi, đã tự động xáo!');
  else animateMoves(moves);
}

/* ========== GRAVITY ========== */
// Mỗi "đường" là danh sách ô; các con thú được dồn về đầu danh sách
function gravityLines(mode) {
  const range = (from, to) => {
    const step = from <= to ? 1 : -1;
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step);
  };
  const right = BOARD_W - 1;
  const bottom = BOARD_H - 1;
  const midX = BOARD_W / 2;
  const midY = BOARD_H / 2;
  const columns = {
    down:    [range(bottom, 0)],
    up:      [range(0, bottom)],
    centerY: [range(midY - 1, 0), range(midY, bottom)],
    splitY:  [range(0, midY - 1), range(bottom, midY)]
  }[mode];
  const rows = {
    left:    [range(0, right)],
    right:   [range(right, 0)],
    centerX: [range(midX - 1, 0), range(midX, right)],
    splitX:  [range(0, midX - 1), range(right, midX)]
  }[mode];
  const lines = [];
  if (columns) range(0, right).forEach(x => columns.forEach(ys => lines.push(ys.map(y => ({ x, y })))));
  if (rows) range(0, bottom).forEach(y => rows.forEach(xs => lines.push(xs.map(x => ({ x, y })))));
  return lines;
}

function applyGravity(mode) {
  const moves = [];
  gravityLines(mode).forEach(line => {
    let slot = 0;
    line.forEach((from, i) => {
      const val = grid[from.y][from.x];
      if (!val) return;
      const to = line[slot++];
      if (slot - 1 === i) return;
      grid[from.y][from.x] = null;
      grid[to.y][to.x] = val;
      moves.push({ from, to });
    });
  });
  return moves;
}

function animateMoves(moves) {
  if (reducedMotion.matches) return;
  const m = boardMetrics();
  moves.forEach(({ from, to }) => {
    const dx = (from.x - to.x) * m.stepX;
    const dy = (from.y - to.y) * m.stepY;
    getCellEl(to.x, to.y).animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
      { duration: 160, easing: 'ease-out' }
    );
  });
}

/* ========== PARTICLES ========== */
function spawnMatchParticles(a, b) {
  if (reducedMotion.matches) return;
  const m = boardMetrics();
  [a, b].forEach(p => {
    const c = cellCenter(p, m);
    for (let i = 0; i < 12; i++) {
      particles.push({
        x: c.x, y: c.y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        color: `hsl(${20 + Math.random() * 40}, 90%, 55%)`,
        size: 3 + Math.random() * 4
      });
    }
  });
  if (!particleLoopId) particleLoop();
}

let particleLoopId = null;
function particleLoop() {
  pCtx.clearRect(0, 0, boardWrap.clientWidth, boardWrap.clientHeight);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
    p.life -= p.decay;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    pCtx.globalAlpha = p.life;
    pCtx.fillStyle = p.color;
    pCtx.beginPath();
    pCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    pCtx.fill();
  }
  pCtx.globalAlpha = 1;
  if (particles.length) {
    particleLoopId = requestAnimationFrame(particleLoop);
  } else {
    particleLoopId = null;
  }
}

/* ========== PATH FINDING (Onet) ========== */
// Đường nối tối đa 2 lần rẽ, được đi vòng ra ngoài bàn 1 ô.
// Thử lần lượt 0, 1, 2 lần rẽ; cùng số lần rẽ thì lấy đường ngắn nhất.
function findPath(a, b) {
  if (a.x === b.x || a.y === b.y) {
    const straight = tracePath([a, b]);
    if (straight) return straight;
  }
  const oneTurn = shortestPath([
    [a, { x: b.x, y: a.y }, b],
    [a, { x: a.x, y: b.y }, b]
  ]);
  if (oneTurn) return oneTurn;
  const routes = [];
  for (let x = -1; x <= BOARD_W; x++) routes.push([a, { x, y: a.y }, { x, y: b.y }, b]);
  for (let y = -1; y <= BOARD_H; y++) routes.push([a, { x: a.x, y }, { x: b.x, y }, b]);
  return shortestPath(routes);
}

function shortestPath(routes) {
  let best = null;
  routes.forEach(corners => {
    const cellsOnPath = tracePath(corners);
    if (cellsOnPath && (!best || cellsOnPath.length < best.length)) best = cellsOnPath;
  });
  return best;
}

// Đi từng ô qua các góc; trả về null nếu bị chặn trước khi tới đích
function tracePath(corners) {
  const end = corners[corners.length - 1];
  const steps = [{ x: corners[0].x, y: corners[0].y }];
  let { x, y } = corners[0];
  for (let i = 1; i < corners.length; i++) {
    const dx = Math.sign(corners[i].x - x);
    const dy = Math.sign(corners[i].y - y);
    while (x !== corners[i].x || y !== corners[i].y) {
      x += dx;
      y += dy;
      steps.push({ x, y });
      if (x === end.x && y === end.y) return steps;
      if (!isFree(x, y)) return null;
    }
  }
  return steps;
}

function isFree(x, y) {
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return true;
  return grid[y][x] === null;
}

/* ========== DRAW PATH ========== */
// Kích thước bàn theo toạ độ canvas (gốc là mép trong viền của boardWrap)
function boardMetrics() {
  const wrapRect = boardWrap.getBoundingClientRect();
  const rect = board.getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(board).columnGap) || 0;
  const cellW = (rect.width - gap * (BOARD_W - 1)) / BOARD_W;
  const cellH = (rect.height - gap * (BOARD_H - 1)) / BOARD_H;
  return {
    left: rect.left - wrapRect.left - boardWrap.clientLeft,
    top: rect.top - wrapRect.top - boardWrap.clientTop,
    width: rect.width,
    height: rect.height,
    cellW, cellH,
    stepX: cellW + gap,
    stepY: cellH + gap
  };
}

function cellCenter(p, m) {
  // Ô ngoài bàn nằm giữa phần padding để đường nối luôn nhìn thấy
  const axis = (i, count, start, size, step, cell, total) => {
    if (i < 0) return start / 2;
    if (i >= count) return (start + size + total) / 2;
    return start + i * step + cell / 2;
  };
  return {
    x: axis(p.x, BOARD_W, m.left, m.width, m.stepX, m.cellW, boardWrap.clientWidth),
    y: axis(p.y, BOARD_H, m.top, m.height, m.stepY, m.cellH, boardWrap.clientHeight)
  };
}

function drawPath(route) {
  if (route.length < 2) return;
  clearCanvas();
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e85d04';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(232,93,4,.45)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  const m = boardMetrics();
  route.forEach((p, i) => {
    const c = cellCenter(p, m);
    if (i === 0) ctx.moveTo(c.x, c.y);
    else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
}

function clearCanvas() {
  ctx.clearRect(0, 0, boardWrap.clientWidth, boardWrap.clientHeight);
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(boardWrap.clientWidth * dpr);
  const h = Math.round(boardWrap.clientHeight * dpr);
  [[lineLayer, ctx], [particleLayer, pCtx]].forEach(([canvas, c]) => {
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  });
}

/* ========== SOLVABILITY ========== */
// Đảm bảo còn ít nhất 1 nước đi. Trả về true nếu phải xáo bàn.
function ensureSolvable() {
  if (findAnyHint()) return false;
  for (let i = 0; i < MAX_SHUFFLES; i++) {
    shuffleTiles();
    if (findAnyHint()) return true;
  }
  forcePair();
  return true;
}

// Luôn tạo được nước đi: hai ô trên cùng của hai cột khác nhau nối được
// qua phía trên bàn; nếu chỉ còn một cột thì hai ô kề nhau nối thẳng.
function forcePair() {
  const tiles = listTiles();
  const p = tiles[0];
  const q = tiles.find(t => t.x !== p.x && !tiles.some(o => o.x === t.x && o.y < t.y)) || tiles[1];
  const val = grid[p.y][p.x];
  const twin = tiles.find(t => t !== p && grid[t.y][t.x] === val);
  grid[twin.y][twin.x] = grid[q.y][q.x];
  grid[q.y][q.x] = val;
}

function listTiles() {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      if (grid[y][x]) tiles.push({ x, y });
    }
  }
  return tiles;
}

function findAnyHint() {
  const positions = {};
  listTiles().forEach(p => {
    const val = grid[p.y][p.x];
    if (!positions[val]) positions[val] = [];
    positions[val].push(p);
  });
  for (const val in positions) {
    const arr = positions[val];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        if (findPath(arr[i], arr[j])) return [arr[i], arr[j]];
      }
    }
  }
  return null;
}

function shuffleTiles() {
  const tiles = listTiles();
  const values = shuffleArray(tiles.map(p => grid[p.y][p.x]));
  tiles.forEach((p, i) => { grid[p.y][p.x] = values[i]; });
}

/* ========== HINT ========== */
let hintCells = [];
let hintTimer = null;

function showHint(pair) {
  clearHint();
  hintCells = pair.map(p => getCellEl(p.x, p.y));
  hintCells.forEach(el => el.classList.add('hint'));
  hintTimer = setTimeout(clearHint, 1200);
}

function clearHint() {
  clearTimeout(hintTimer);
  hintCells.forEach(el => el.classList.remove('hint'));
  hintCells = [];
}

/* ========== TIMER & STATS ========== */
function startTimer() {
  stopTimer();
  updateTimeBar();
  lastTick = performance.now();
  timerId = setInterval(tick, 200);
}

// Chỉ trừ giờ khi đang chơi, nên không thể hết giờ giữa lúc đang nối
function tick() {
  const now = performance.now();
  const elapsed = Math.min(1, (now - lastTick) / 1000);
  lastTick = now;
  if (state !== 'playing' || paused) return;
  timeLeft = Math.max(0, timeLeft - elapsed);
  updateTimeBar();
  if (timeLeft <= 0) gameOver();
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function updateTimeBar() {
  timeBar.style.width = (timeLeft / levelTime) * 100 + '%';
  const sec = Math.ceil(timeLeft);
  timeStat.textContent = `⏱️ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function updateStats() {
  levelStat.textContent = level;
  scoreStat.textContent = score;
  highStat.textContent = highScore;
  modeStat.textContent = levelMode(level).label;
}

function updateControls() {
  shuffleBtn.disabled = paused || state === 'over';
  hintBtn.disabled = paused || state === 'over';
  pauseBtn.disabled = state === 'over';
  pauseBtn.textContent = paused ? '▶️ Tiếp tục' : '⏸️ Tạm dừng';
}

function gameOver() {
  state = 'over';
  stopTimer();
  setSelected(null);
  clearHint();
  saveHighScore();
  updateControls();
  playSound('gameover');
  const record = highScore > startHigh;
  openModal({
    title: '⏰ Hết giờ!',
    body: [
      `Level: ${level}`,
      `Điểm: ${score}`,
      `Cao nhất: ${highScore}`,
      ...(record ? ['🎉 Kỷ lục mới!'] : [])
    ],
    ok: '🔄 Chơi lại',
    cancel: '← Về Arcade',
    focus: modalTitle,
    onOk: () => {
      initGame();
      focusBoard();
    },
    onCancel: goToArcade
  });
}

/* ========== PAUSE ========== */
function setPaused(value) {
  if (state === 'over') value = false;
  // Bỏ phần giây lẻ trước khi đổi trạng thái để không trừ nhầm thời gian dừng
  if (timerId && value !== paused) tick();
  if (state === 'over') return;
  paused = value;
  boardWrap.classList.toggle('paused', paused);
  pauseCover.hidden = !paused;
  updateControls();
}

function pauseGame() {
  setPaused(true);
  if (paused && !modal.open) resumeBtn.focus({ preventScroll: true });
}

/* ========== MODAL ========== */
let modalActions = null;

function openModal(opts) {
  modalActions = opts;
  modalTitle.textContent = opts.title;
  modalBody.innerHTML = '';
  opts.body.forEach(text => {
    const p = document.createElement('p');
    p.textContent = text;
    modalBody.appendChild(p);
  });
  modalOk.textContent = opts.ok;
  modalCancel.textContent = opts.cancel;
  modal.showModal();
  opts.focus.focus();
}

function closeModal(action) {
  const opts = modalActions;
  modalActions = null;
  modal.close();
  if (opts && opts[action]) opts[action]();
}

function confirmRestart() {
  if (state === 'over') {
    initGame();
    return;
  }
  const wasPaused = paused;
  setPaused(true);
  if (state === 'over') return; // vừa hết giờ đúng lúc bấm
  const resume = () => setPaused(wasPaused || document.hidden);
  openModal({
    title: 'Chơi lại từ đầu?',
    body: ['Bạn sẽ quay về level 1 và điểm hiện tại trở về 0.'],
    ok: '🔄 Chơi lại',
    cancel: 'Chơi tiếp',
    focus: modalCancel,
    onOk: () => {
      saveHighScore();
      setPaused(false);
      initGame();
      focusBoard();
    },
    onCancel: resume,
    onDismiss: resume
  });
}

function goToArcade() {
  location.href = '../index.html';
}

/* ========== SOUND ========== */
let audioCtx = null;
let muted = readStore('pikachu_muted') === '1';

// Mỗi nốt: [tần số, thời điểm bắt đầu, độ dài]
const SOUNDS = {
  select:   { type: 'sine',     gain: 0.08, notes: [[620, 0, 0.06]] },
  match:    { type: 'triangle', gain: 0.16, notes: [[660, 0, 0.09], [990, 0.07, 0.13]] },
  invalid:  { type: 'square',   gain: 0.05, notes: [[180, 0, 0.09], [140, 0.08, 0.12]] },
  levelup:  { type: 'triangle', gain: 0.16, notes: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.25]] },
  gameover: { type: 'triangle', gain: 0.16, notes: [[440, 0, 0.18], [349, 0.17, 0.18], [262, 0.34, 0.4]] }
};

function playSound(name) {
  if (muted) return;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  if (!audioCtx) audioCtx = new AudioCtor();
  if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  const { type, gain, notes } = SOUNDS[name];
  notes.forEach(([freq, delay, length]) => {
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + length);
  });
}

function updateMuteBtn() {
  muteBtn.textContent = muted ? '🔇 Đã tắt tiếng' : '🔊 Âm thanh';
  muteBtn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh');
}

/* ========== KEYBOARD ========== */
// Cả bàn chỉ là một điểm dừng Tab, di chuyển giữa các ô bằng phím mũi tên
function setFocusPos(x, y) {
  getCellEl(focusPos.x, focusPos.y).tabIndex = -1;
  focusPos = { x, y };
  getCellEl(x, y).tabIndex = 0;
}

function focusBoard() {
  getCellEl(focusPos.x, focusPos.y).focus({ preventScroll: true });
}

board.addEventListener('keydown', e => {
  const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (!dir) return;
  e.preventDefault();
  const x = Math.min(BOARD_W - 1, Math.max(0, focusPos.x + dir[0]));
  const y = Math.min(BOARD_H - 1, Math.max(0, focusPos.y + dir[1]));
  getCellEl(x, y).focus();
});

/* ========== UI HELPERS ========== */
let toastTimer = null;
function showToast(msg, ms = 2000) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
}

/* ========== EVENTS ========== */
restartBtn.addEventListener('click', confirmRestart);

shuffleBtn.addEventListener('click', () => {
  if (state !== 'playing' || paused) return;
  score = Math.max(0, score - 50);
  updateStats();
  setSelected(null);
  clearHint();
  shuffleTiles();
  ensureSolvable();
  renderBoard();
  showToast('🔀 Đã xáo trộn bàn cờ!');
});

hintBtn.addEventListener('click', () => {
  if (state !== 'playing' || paused) return;
  const hint = findAnyHint();
  if (!hint) return; // ensureSolvable luôn giữ bàn còn nước đi
  score = Math.max(0, score - 30);
  updateStats();
  showHint(hint);
});

pauseBtn.addEventListener('click', () => {
  if (paused) setPaused(false);
  else pauseGame();
});

resumeBtn.addEventListener('click', () => {
  setPaused(false);
  focusBoard();
});

muteBtn.addEventListener('click', () => {
  muted = !muted;
  writeStore('pikachu_muted', muted ? '1' : '0');
  updateMuteBtn();
  playSound('select');
});

document.getElementById('backBtn').addEventListener('click', goToArcade);

modalOk.addEventListener('click', () => closeModal('onOk'));
modalCancel.addEventListener('click', () => closeModal('onCancel'));
// Đóng bằng phím Esc
modal.addEventListener('close', () => {
  if (!modalActions) return;
  const opts = modalActions;
  modalActions = null;
  if (opts.onDismiss) opts.onDismiss();
  else restartBtn.focus();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});

new ResizeObserver(resizeCanvas).observe(boardWrap);
window.addEventListener('resize', resizeCanvas);

/* ========== BOOT ========== */
createCells();
updateMuteBtn();
window.addEventListener('load', () => {
  resizeCanvas();
  initGame();
  if (document.hidden) pauseGame();
});
