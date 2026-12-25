#!/usr/bin/env node
/* Kiểm tra toàn bộ màn của Regex Lab.
   Chạy:  node tools/check-regex-levels.js
   Thoát với mã 1 nếu có màn hỏng. Với mỗi màn, bảo đảm rằng:
     - id không trùng, thuộc đúng chương, có đủ trường bắt buộc
     - chuỗi thử ngắn (≤ MAX_TEXT), không trùng nhau, không rỗng
     - màn kiểu 'exact' có đánh dấu «…» ở mọi chuỗi phải khớp
     - lời giải mẫu giải được màn, dài không quá mức chuẩn (par) và không quá MAX_LEN
     - không biểu thức tầm thường nào (rỗng, ., .*, \w+ …) giải được màn,
       trừ những lời giải thay thế được khai báo rõ trong accept
     - các "bẫy" (traps) khai báo trong màn đều KHÔNG giải được
     - có ít nhất 2 gợi ý, và không gợi ý nào chép nguyên lời giải
     - có trang sổ tay đủ các mục */
'use strict';

const path = require('path');
const dir = path.join(__dirname, '..', 'game', 'regex-lab');
const E = require(path.join(dir, 'engine.js'));
const { CHAPTERS, LEVELS } = require(path.join(dir, 'levels.js'));
const NOTES = require(path.join(dir, 'notes.js'));

const TRIVIAL = ['', '.', '.*', '.+', '.?', '.*?', '.+?', '^', '$', '^$', '^.*$', '^.+$', '(.*)', '[^]*', '[^]+',
  '\\w', '\\w+', '\\w*', '\\W', '\\S', '\\S+', '\\S*', '\\d', '\\d+', '\\D', '\\D+', '\\b', '\\B', '[a-z]+', '[A-Z]+', 'a', 'e'];
const MODES = ['part', 'full', 'exact'];
const NOTE_FIELDS = ['title', 'body', 'syntax', 'example', 'use', 'pitfall'];

let failures = 0;
const seen = new Set();
const perChapter = {};

for (const lv of LEVELS) {
  const before = failures;
  const err = msg => { failures++; console.error(`✗ ${lv.id || '(không id)'}: ${msg}`); };

  if (!/^\d+-\d+$/.test(lv.id || '')) err('id sai định dạng');
  if (seen.has(lv.id)) err('id bị trùng');
  seen.add(lv.id);
  if (!CHAPTERS.some(c => c.n === lv.ch)) err(`chương ${lv.ch} không tồn tại`);
  if (String(lv.ch) !== String(lv.id).split('-')[0]) err('id không khớp số chương');
  perChapter[lv.ch] = (perChapter[lv.ch] || 0) + 1;
  for (const f of ['title', 'brief', 'solution']) if (typeof lv[f] !== 'string' || !lv[f].trim()) err(`thiếu ${f}`);
  if (!MODES.includes(lv.mode)) err(`mode lạ: ${lv.mode}`);
  if (!Number.isInteger(lv.par) || lv.par < 1) err('par phải là số nguyên dương');
  if (!Array.isArray(lv.pos) || lv.pos.length < 2) err('cần ít nhất 2 chuỗi phải khớp');
  if (!Array.isArray(lv.neg) || lv.neg.length < 2) err('cần ít nhất 2 chuỗi không được khớp');
  if (failures > before) continue;

  // Chuỗi thử
  const texts = [];
  for (const raw of lv.pos.concat(lv.neg)) {
    const { text, want } = E.parseMarked(raw);
    const isPos = lv.pos.includes(raw);
    if (!text.length) err('có chuỗi rỗng');
    if (text.length > E.MAX_TEXT) err(`chuỗi quá dài (${text.length} > ${E.MAX_TEXT}): ${text}`);
    if (texts.includes(text)) err(`chuỗi bị lặp: ${text}`);
    texts.push(text);
    if (lv.mode === 'exact' && isPos && !want.length) err(`chuỗi phải khớp thiếu dấu «…»: ${raw}`);
    if ((lv.mode !== 'exact' || !isPos) && /[«»]/.test(raw)) err(`dấu «…» đặt nhầm chỗ: ${raw}`);
    if (want.some(([a, b]) => b <= a)) err(`đoạn đánh dấu rỗng: ${raw}`);
  }

  // Lời giải mẫu
  const sol = lv.solution;
  const res = E.evaluate(lv, sol);
  if (!res.ok) err(`lời giải mẫu không biên dịch được: ${res.error}`);
  else if (!res.solved) {
    const bad = res.pos.filter(r => !r.ok).map(r => '+' + r.text).concat(res.neg.filter(r => !r.ok).map(r => '−' + r.text));
    err(`lời giải mẫu /${sol}/ không giải được màn (hỏng ở: ${bad.join(' | ')})`);
  }
  if (sol.length > lv.par) err(`lời giải mẫu dài ${sol.length} > chuẩn ${lv.par}`);
  if (sol.length > E.MAX_LEN) err(`lời giải mẫu dài hơn giới hạn gõ (${E.MAX_LEN})`);
  if (lv.par > E.MAX_LEN) err('par lớn hơn giới hạn gõ');
  if (E.stars(lv, { src: sol, hintUsed: false }).total !== 3) err('lời giải mẫu không đạt 3 sao');

  // Biểu thức tầm thường và các bẫy
  for (const p of TRIVIAL) {
    if (p === sol || (lv.accept || []).includes(p)) continue;
    if (E.isSolved(lv, p)) err(`bị giải bởi biểu thức tầm thường /${p}/`);
  }
  for (const p of lv.traps || []) {
    if (!E.compile(p).ok) err(`bẫy /${p}/ không biên dịch được`);
    else if (E.isSolved(lv, p)) err(`bẫy /${p}/ lại giải được màn`);
  }
  for (const p of lv.accept || []) {
    if (!E.isSolved(lv, p)) err(`lời giải thay thế /${p}/ không giải được màn`);
  }
  if (!(lv.traps || []).length) err('chưa khai báo bẫy nào');

  // Gợi ý
  if (!Array.isArray(lv.hints) || lv.hints.length < 2) err('cần ít nhất 2 gợi ý');
  else for (const hnt of lv.hints) {
    if (typeof hnt !== 'string' || !hnt.trim()) err('gợi ý rỗng');
    else if (hnt.includes(sol)) err('gợi ý chép nguyên lời giải');
  }

  // Sổ tay
  const note = NOTES[lv.id];
  if (!note) err('thiếu trang sổ tay');
  else for (const f of NOTE_FIELDS) if (typeof note[f] !== 'string' || !note[f].trim()) err(`sổ tay thiếu mục ${f}`);

  if (failures === before) {
    console.log(`✓ ${lv.id.padEnd(4)} ${lv.mode.padEnd(5)} ${String(lv.pos.length).padStart(2)}+ ${String(lv.neg.length).padStart(2)}−  dài ${String(sol.length).padStart(2)}/${String(lv.par).padEnd(2)}  ${lv.title}`);
  }
}

for (const id of Object.keys(NOTES)) {
  if (!seen.has(id)) { failures++; console.error(`✗ sổ tay có trang ${id} nhưng không có màn tương ứng`); }
}
for (const c of CHAPTERS) {
  if (!perChapter[c.n]) { failures++; console.error(`✗ chương ${c.n} không có màn nào`); }
}

// Engine không được ném lỗi với đầu vào hỏng
for (const bad of ['(', '[', 'a{2,1}', '*', '\\', '(?<', 'x'.repeat(E.MAX_LEN + 1), '(?<=a', '\\1(', '[z-a]']) {
  try {
    const r = E.evaluate(LEVELS[0], bad);
    if (r.ok || r.solved || !r.error) { failures++; console.error(`✗ engine: /${bad.slice(0, 12)}/ đáng lẽ phải báo lỗi nhẹ nhàng`); }
  } catch (e) {
    failures++;
    console.error(`✗ engine ném lỗi với /${bad.slice(0, 12)}/: ${e.message}`);
  }
}

if (failures) {
  console.error(`\n${failures} lỗi.`);
  process.exit(1);
}
const dist = CHAPTERS.map(c => `${c.roman}:${perChapter[c.n]}`).join(' ');
console.log(`\nTất cả ${LEVELS.length} màn đều hợp lệ (${dist}) — tối đa ${LEVELS.length * 3} sao.`);
