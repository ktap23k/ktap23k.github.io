/* =========================================================
   REGEX LAB — ENGINE
   Luật chơi thuần tuý, không đụng tới DOM: biên dịch biểu thức, chấm từng
   chuỗi, tính sao. Chạy được ở ba nơi: trang web, Web Worker (worker.js)
   và Node (tools/check-regex-levels.js).

   Ba kiểu chấm của một màn (level.mode):
     'part'  — chỉ cần biểu thức khớp ở đâu đó trong chuỗi.
     'full'  — biểu thức phải khớp trọn chuỗi, như thể đã bọc ^(?: … )$.
     'exact' — các đoạn khớp (tìm lần lượt như cờ g) phải trùng đúng những
               đoạn được đánh dấu «…» trong chuỗi "phải khớp".
   Chuỗi "không được khớp" ở kiểu 'part' và 'exact' hỏng khi có bất kỳ chỗ khớp nào.

   Chống treo máy: engine giới hạn độ dài biểu thức (MAX_LEN) và số lần khớp
   trên một chuỗi (MAX_MATCHES); phần còn lại do ui.js lo bằng cách chạy
   evaluate() trong Web Worker có hẹn giờ.
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RegexEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_LEN = 80;        // độ dài tối đa của biểu thức người chơi gõ
  const MAX_TEXT = 40;       // độ dài tối đa của một chuỗi thử (checker kiểm tra)
  const MAX_MATCHES = 40;    // số đoạn khớp tối đa ghi nhận trên một chuỗi
  const MARK_OPEN = '«';
  const MARK_CLOSE = '»';

  /** Tách dấu «…» khỏi chuỗi: trả về văn bản sạch và các đoạn [bắt đầu, kết thúc). */
  function parseMarked(raw) {
    let text = '';
    const want = [];
    let open = -1;
    for (const ch of raw) {
      if (ch === MARK_OPEN) open = text.length;
      else if (ch === MARK_CLOSE) { if (open >= 0) want.push([open, text.length]); open = -1; }
      else text += ch;
    }
    return { text, want };
  }

  /** Đổi thông báo lỗi của trình duyệt (mỗi engine một kiểu) sang một câu tiếng Việt. */
  const ERRORS = [
    [/unterminated group|unterminated parenthetical|missing \)/i, 'Còn thiếu dấu ) để đóng nhóm.'],
    [/unmatched '?\)|unmatched parenthes/i, 'Thừa một dấu ) — chưa có dấu ( nào mở.'],
    [/unterminated character class|missing terminating \]|missing \]/i, 'Còn thiếu dấu ] để đóng lớp ký tự.'],
    [/nothing to repeat/i, 'Lượng từ (* + ? {n}) đang đứng trơ trọi — phía trước chưa có gì để lặp.'],
    [/\\ at end of pattern/i, 'Dấu \\ ở cuối chưa thoát ký tự nào.'],
    [/numbers out of order/i, 'Trong {n,m}, số trước phải không lớn hơn số sau.'],
    [/range out of order|invalid range/i, 'Khoảng trong [ ] bị ngược, ví dụ [z-a].'],
    [/invalid group|invalid regexp group|unrecognized character after \(\?/i, 'Nhóm (?…) chưa hợp lệ, hoặc trình duyệt này chưa hỗ trợ cú pháp đó.'],
    [/invalid (named )?(capture )?reference|invalid named reference/i, 'Tham chiếu ngược trỏ tới một nhóm không tồn tại.'],
    [/incomplete quantifier|lone quantifier/i, 'Lượng từ { } chưa viết xong.'],
    [/invalid escape|invalid identity escape|invalid unicode escape/i, 'Chuỗi thoát sau dấu \\ không hợp lệ.'],
    [/too (big|large)|stack|out of memory/i, 'Biểu thức quá lớn để biên dịch.'],
  ];
  function explain(err) {
    const msg = String((err && err.message) || err || '');
    for (const [re, vi] of ERRORS) if (re.test(msg)) return vi;
    return 'Biểu thức chưa hợp lệ — xem lại các dấu ngoặc và dấu \\.';
  }

  /**
   * Biên dịch biểu thức. Không bao giờ ném lỗi.
   * Trả về { ok, empty, error, any, all, full }.
   */
  function compile(src) {
    if (typeof src !== 'string' || src === '') return { ok: false, empty: true, error: '' };
    if (src.length > MAX_LEN) return { ok: false, empty: false, error: `Biểu thức dài quá ${MAX_LEN} ký tự.` };
    try {
      return {
        ok: true,
        empty: false,
        error: '',
        any: new RegExp(src),
        all: new RegExp(src, 'g'),
        full: new RegExp('^(?:' + src + ')$'),
      };
    } catch (e) {
      return { ok: false, empty: false, error: explain(e) };
    }
  }

  /** Mọi đoạn khớp khác rỗng, tìm lần lượt từ trái sang phải như cờ g. */
  function findAll(reAll, text) {
    const out = [];
    reAll.lastIndex = 0;
    let m;
    let guard = 0;
    while ((m = reAll.exec(text)) !== null && guard++ < MAX_TEXT + MAX_MATCHES) {
      if (m[0].length === 0) { reAll.lastIndex++; continue; }
      out.push([m.index, m.index + m[0].length]);
      if (out.length >= MAX_MATCHES) break;
    }
    return out;
  }

  const sameRanges = (a, b) => a.length === b.length && a.every((r, i) => r[0] === b[i][0] && r[1] === b[i][1]);

  function judge(level, c, raw, isPos) {
    const { text, want } = parseMarked(raw);
    let ranges = findAll(c.all, text);
    let matched;
    let partial = false;
    if (level.mode === 'full') {
      matched = c.full.test(text);
      if (matched) ranges = text.length ? [[0, text.length]] : [];
      else partial = ranges.length > 0;   // có khớp một phần nhưng chưa trọn chuỗi
    } else if (level.mode === 'exact' && isPos) {
      matched = sameRanges(ranges, want);
      partial = !matched && ranges.length > 0;
    } else {
      matched = c.any.test(text);
    }
    return { text, want, ranges, partial, matched, ok: isPos ? matched : !matched };
  }

  /**
   * Chấm một biểu thức trên một màn.
   * → { ok, empty, error, pos: [...], neg: [...], passed, total, solved }
   */
  function evaluate(level, src) {
    const c = compile(src);
    const total = level.pos.length + level.neg.length;
    if (!c.ok) return { ok: false, empty: c.empty, error: c.error, pos: [], neg: [], passed: 0, total, solved: false };
    const pos = level.pos.map(s => judge(level, c, s, true));
    const neg = level.neg.map(s => judge(level, c, s, false));
    const passed = pos.filter(r => r.ok).length + neg.filter(r => r.ok).length;
    return { ok: true, empty: false, error: '', pos, neg, passed, total, solved: passed === total };
  }

  const isSolved = (level, src) => evaluate(level, src).solved;

  /** Ba sao: giải được · không dùng gợi ý · biểu thức không dài hơn mức chuẩn. */
  function stars(level, run) {
    const checks = [true, !run.hintUsed, run.src.length <= level.par];
    return { checks, total: checks.filter(Boolean).length };
  }

  return { MAX_LEN, MAX_TEXT, MAX_MATCHES, parseMarked, compile, explain, findAll, evaluate, isSolved, stars };
});
