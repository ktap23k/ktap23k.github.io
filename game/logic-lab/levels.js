/* =========================================================
   LOGIC LAB — LEVELS
   Mỗi màn: sơ đồ mạch có vài ô trống ('?'), một khay cổng và lời giải mẫu.
   Bảng chân trị mục tiêu được tính từ lời giải mẫu.
   Toạ độ: c = cột (đầu vào ở cột 0), r = hàng (được phép lẻ / âm).
   Kiểm tra bằng: node tools/check-logic-levels.js
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LogicLevels = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const I = (id, r, label) => ({ id, r, label });
  const N = (id, g, ins, c, r) => ({ id, g, in: ins, c, r });
  const O = (id, from, r, label) => ({ id, from, r, label });

  // Các khung mạch dùng lại nhiều lần
  const one2 = () => ({ // A,B → [?] → Y
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A', 'B'], 1, 0.5)],
    outs: [O('Y', 's1', 0.5)],
  });
  const chain21 = () => ({ // A,B → [?] → [?] → Y
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A', 'B'], 1, 0.5), N('s2', '?', ['s1'], 2, 0.5)],
    outs: [O('Y', 's2', 0.5)],
  });
  const notThen2 = () => ({ // A → [?] ┐ B ─┴→ [?] → Y
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A'], 1, 0), N('s2', '?', ['s1', 'B'], 2, 0.5)],
    outs: [O('Y', 's2', 0.5)],
  });
  const cascade3 = () => ({ // (A ? B) ? C
    inputs: [I('A', 0), I('B', 1), I('C', 2)],
    nodes: [N('s1', '?', ['A', 'B'], 1, 0.5), N('s2', '?', ['s1', 'C'], 2, 1.25)],
    outs: [O('Y', 's2', 1.25)],
  });
  const twoInverters = fixed => ({ // A→[?]┐ B→[?]┴→ gate → Y
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A'], 1, 0), N('s2', '?', ['B'], 1, 1), N('g1', fixed, ['s1', 's2'], 2, 0.5)],
    outs: [O('Y', 'g1', 0.5)],
  });
  const tiedPair = () => ({ // [?](A,A), [?](B,B) → [?] → Y
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A', 'A'], 1, 0), N('s2', '?', ['B', 'B'], 1, 1), N('s3', '?', ['s1', 's2'], 2, 0.5)],
    outs: [O('Y', 's3', 0.5)],
  });
  const diamond = () => ({ // khung XOR 4 cổng kinh điển
    inputs: [I('A', 0), I('B', 1.5)],
    nodes: [
      N('s1', '?', ['A', 'B'], 1, 0.75),
      N('s2', '?', ['A', 's1'], 2, 0),
      N('s3', '?', ['s1', 'B'], 2, 1.5),
      N('s4', '?', ['s2', 's3'], 3, 0.75),
    ],
    outs: [O('Y', 's4', 0.75)],
  });
  const twoByTwo = (o1, o2) => ({ // hai cổng cùng nhận A,B → hai đầu ra
    inputs: [I('A', 0), I('B', 1)],
    nodes: [N('s1', '?', ['A', 'B'], 1, 0), N('s2', '?', ['A', 'B'], 1, 1)],
    outs: [O(o1, 's1', 0), O(o2, 's2', 1)],
  });

  const CHAPTERS = [
    { id: 1, roman: 'I', title: 'Cổng cơ bản', desc: 'NOT, AND, OR — ba viên gạch của mọi mạch số.' },
    { id: 2, roman: 'II', title: 'Ghép cổng & De Morgan', desc: 'NAND, NOR và hai định luật đổi qua lại giữa ∧ và ∨.' },
    { id: 3, roman: 'III', title: 'XOR & tính chẵn lẻ', desc: 'Phép "khác nhau" — nền của so sánh, kiểm lỗi và mã hoá.' },
    { id: 4, roman: 'IV', title: 'Cổng vạn năng', desc: 'Chỉ với NAND (hoặc chỉ NOR) là dựng được mọi hàm logic.' },
    { id: 5, roman: 'V', title: 'Mạch số học', desc: 'Cộng, trừ, so sánh, chọn kênh — và một ALU tí hon.' },
  ];

  const LEVELS = [
    /* ───────── I. Cổng cơ bản ───────── */
    {
      id: '1-1', title: 'Phủ định', goal: 'Y = ¬A',
      brief: 'Đèn Y phải sáng khi công tắc A tắt, và ngược lại.',
      inputs: [I('A', 0)], nodes: [N('s1', '?', ['A'], 1, 0)], outs: [O('Y', 's1', 0)],
      tray: ['BUF', 'NOT'], solution: { s1: 'NOT' },
    },
    {
      id: '1-2', title: 'Cả hai cùng bật', goal: 'Y = A ∧ B',
      brief: 'Đèn chỉ sáng khi cả A lẫn B đều bật.',
      ...one2(), tray: ['OR', 'AND'], solution: { s1: 'AND' },
    },
    {
      id: '1-3', title: 'Một trong hai', goal: 'Y = A ∨ B',
      brief: 'Đèn sáng khi có ít nhất một công tắc bật.',
      ...one2(), tray: ['AND', 'NOT', 'OR'], solution: { s1: 'OR' },
    },
    {
      id: '1-4', title: 'Chỉ B mà không A', goal: 'Y = ¬A ∧ B',
      brief: 'Đèn sáng đúng một trường hợp: A tắt và B bật.',
      ...notThen2(), tray: ['BUF', 'NOT', 'AND', 'OR'], solution: { s1: 'NOT', s2: 'AND' },
    },
    {
      id: '1-5', title: 'Chìa khoá dự phòng', goal: 'Y = (A ∧ B) ∨ C',
      brief: 'Cửa mở khi có đủ hai chìa A và B, hoặc có chìa vạn năng C.',
      ...cascade3(), tray: ['AND', 'OR', 'AND', 'OR'], solution: { s1: 'AND', s2: 'OR' },
    },
    {
      id: '1-6', title: 'Biểu quyết đa số', goal: 'Y = AB ∨ BC ∨ AC',
      brief: 'Ba người bỏ phiếu. Đèn sáng khi có ít nhất hai phiếu thuận.',
      inputs: [I('A', 0), I('B', 1), I('C', 2)],
      nodes: [
        N('s1', '?', ['A', 'B'], 1, 0), N('s2', '?', ['B', 'C'], 1, 1), N('s3', '?', ['A', 'C'], 1, 2),
        N('s4', '?', ['s1', 's2'], 2, 0.5), N('s5', '?', ['s4', 's3'], 3, 1.25),
      ],
      outs: [O('Y', 's5', 1.25)],
      tray: ['AND', 'AND', 'AND', 'OR', 'OR', 'OR'],
      solution: { s1: 'AND', s2: 'AND', s3: 'AND', s4: 'OR', s5: 'OR' },
    },

    /* ───────── II. Ghép cổng & De Morgan ───────── */
    {
      id: '2-1', title: 'AND rồi đảo', goal: 'Y = ¬(A ∧ B)',
      brief: 'Đèn tắt chỉ khi cả hai công tắc cùng bật.',
      ...chain21(), tray: ['OR', 'AND', 'BUF', 'NOT'], solution: { s1: 'AND', s2: 'NOT' },
    },
    {
      id: '2-2', title: 'Im lặng tuyệt đối', goal: 'Y = ¬(A ∨ B)',
      brief: 'Đèn chỉ sáng khi không công tắc nào bật. Lần này có cổng gộp sẵn dấu đảo.',
      ...one2(), tray: ['NAND', 'OR', 'NOR', 'AND'], solution: { s1: 'NOR' },
    },
    {
      id: '2-3', title: 'De Morgan — vế thứ nhất', goal: '¬(A ∧ B) = ¬A ? ¬B',
      brief: 'Hai đầu vào đã bị đảo sẵn. Cổng nào ghép chúng lại để ra đúng NAND?',
      inputs: [I('A', 0), I('B', 1)],
      nodes: [N('g1', 'NOT', ['A'], 1, 0), N('g2', 'NOT', ['B'], 1, 1), N('s1', '?', ['g1', 'g2'], 2, 0.5)],
      outs: [O('Y', 's1', 0.5)],
      tray: ['AND', 'NOR', 'OR'], solution: { s1: 'OR' },
    },
    {
      id: '2-4', title: 'De Morgan — vế thứ hai', goal: 'A ∧ B = ¬(?A ∨ ?B)',
      brief: 'Cổng NOR đã gắn cứng. Chuẩn bị hai đầu vào sao cho cả mạch hoạt động như AND.',
      ...twoInverters('NOR'), tray: ['BUF', 'NOT', 'BUF', 'NOT'], solution: { s1: 'NOT', s2: 'NOT' },
    },
    {
      id: '2-5', title: 'Phép kéo theo', goal: 'Y = A → B = ¬A ∨ B',
      brief: '"Nếu A thì B": chỉ sai khi A đúng mà B sai.',
      ...notThen2(), tray: ['NAND', 'BUF', 'AND', 'NOT', 'OR'], solution: { s1: 'NOT', s2: 'OR' },
    },
    {
      id: '2-6', title: 'Khoá liên động', goal: 'Y = ¬(A ∧ B) ∧ ¬C',
      brief: 'Máy được chạy khi A và B không cùng bật, và nút dừng C không bị nhấn. Có hai cách xếp.',
      inputs: [I('A', 0), I('B', 1), I('C', 2)],
      nodes: [N('s1', '?', ['A', 'B'], 1, 0.5), N('s2', '?', ['C'], 1, 2), N('s3', '?', ['s1', 's2'], 2, 1.25)],
      outs: [O('Y', 's3', 1.25)],
      tray: ['NAND', 'NOR', 'AND', 'OR', 'NOT', 'BUF'], solution: { s1: 'NAND', s2: 'NOT', s3: 'AND' },
    },

    /* ───────── III. XOR & tính chẵn lẻ ───────── */
    {
      id: '3-1', title: 'Khác nhau', goal: 'Y = A ⊕ B',
      brief: 'Đèn sáng khi hai công tắc ở hai trạng thái khác nhau — như công tắc cầu thang.',
      ...one2(), tray: ['OR', 'NAND', 'XOR', 'AND'], solution: { s1: 'XOR' },
    },
    {
      id: '3-2', title: 'XOR tự chế', goal: 'A ⊕ B = (A ∨ B) ∧ ¬(A ∧ B)',
      brief: 'Không có cổng XOR trong khay. Hãy dựng nó: "có ít nhất một" nhưng "không phải cả hai".',
      inputs: [I('A', 0), I('B', 1)],
      nodes: [N('s1', '?', ['A', 'B'], 1, 0), N('s2', '?', ['A', 'B'], 1, 1), N('s3', '?', ['s1', 's2'], 2, 0.5)],
      outs: [O('Y', 's3', 0.5)],
      tray: ['AND', 'NOR', 'OR', 'NAND'], solution: { s1: 'OR', s2: 'NAND', s3: 'AND' },
    },
    {
      id: '3-3', title: 'Bằng nhau', goal: 'Y = ¬(A ⊕ B)',
      brief: 'Đèn sáng khi A và B giống nhau — bộ so sánh bằng 1 bit.',
      ...chain21(), tray: ['OR', 'XOR', 'AND', 'BUF', 'NOT'], solution: { s1: 'XOR', s2: 'NOT' },
    },
    {
      id: '3-4', title: 'Bit chẵn lẻ', goal: 'Y = A ⊕ B ⊕ C',
      brief: 'Đèn sáng khi số công tắc đang bật là số lẻ.',
      ...cascade3(), tray: ['OR', 'XOR', 'XNOR', 'AND', 'XOR'], solution: { s1: 'XOR', s2: 'XOR' },
    },
    {
      id: '3-5', title: 'Bộ đảo có điều khiển', goal: 'X = A ⊕ S,  Y = B ⊕ S',
      brief: 'Khi S = 0 dữ liệu A, B đi thẳng. Khi S = 1 cả hai bit bị lật.',
      inputs: [I('A', 0), I('B', 1), I('S', 2)],
      nodes: [N('s1', '?', ['A', 'S'], 1, 0), N('s2', '?', ['B', 'S'], 1, 1.5)],
      outs: [O('X', 's1', 0), O('Y', 's2', 1.5)],
      tray: ['AND', 'XOR', 'OR', 'XNOR', 'XOR'], solution: { s1: 'XOR', s2: 'XOR' },
    },
    {
      id: '3-6', title: 'Không đồng thuận', goal: 'Y = (A ⊕ B) ∨ (B ⊕ C)',
      brief: 'Đèn báo khi ba cảm biến không cho cùng một giá trị.',
      inputs: [I('A', 0), I('B', 1), I('C', 2)],
      nodes: [N('s1', '?', ['A', 'B'], 1, 0.5), N('s2', '?', ['B', 'C'], 1, 1.5), N('s3', '?', ['s1', 's2'], 2, 1)],
      outs: [O('Y', 's3', 1)],
      tray: ['XNOR', 'XOR', 'AND', 'OR', 'NAND', 'XOR'], solution: { s1: 'XOR', s2: 'XOR', s3: 'OR' },
    },

    /* ───────── IV. Cổng vạn năng ───────── */
    {
      id: '4-1', title: 'Chập hai chân', goal: 'Y = ¬A',
      brief: 'Không có cổng NOT. Cả hai chân của ô trống đều nối vào A — cổng nào sẽ thành bộ đảo?',
      inputs: [I('A', 0)], nodes: [N('s1', '?', ['A', 'A'], 1, 0)], outs: [O('Y', 's1', 0)],
      tray: ['AND', 'XOR', 'NAND', 'OR'], solution: { s1: 'NAND' },
    },
    {
      id: '4-2', title: 'AND từ NAND', goal: 'Y = A ∧ B',
      brief: 'Khay không có AND. Dựng AND từ những cổng có dấu đảo.',
      inputs: [I('A', 0), I('B', 1)],
      nodes: [N('s1', '?', ['A', 'B'], 1, 0.5), N('s2', '?', ['s1', 's1'], 2, 0.5)],
      outs: [O('Y', 's2', 0.5)],
      tray: ['NAND', 'XOR', 'NOR', 'NAND'], solution: { s1: 'NAND', s2: 'NAND' },
    },
    {
      id: '4-3', title: 'OR từ NAND', goal: 'Y = A ∨ B',
      brief: 'De Morgan quay lại: đảo hai đầu vào rồi NAND.',
      ...tiedPair(), tray: ['NAND', 'XOR', 'NAND', 'NOR', 'NAND'], solution: { s1: 'NAND', s2: 'NAND', s3: 'NAND' },
    },
    {
      id: '4-4', title: 'AND từ NOR', goal: 'Y = A ∧ B',
      brief: 'Đối ngẫu của màn trước: lần này NOR là nhân vật chính.',
      ...tiedPair(), tray: ['NOR', 'XOR', 'NOR', 'NAND', 'NOR'], solution: { s1: 'NOR', s2: 'NOR', s3: 'NOR' },
    },
    {
      id: '4-5', title: 'XOR bốn cổng', goal: 'Y = A ⊕ B',
      brief: 'Mạch kinh điển: bốn cổng giống hệt nhau cho ra XOR.',
      ...diamond(), tray: ['NAND', 'NOR', 'NAND', 'AND', 'NAND', 'NOR', 'NAND'],
      solution: { s1: 'NAND', s2: 'NAND', s3: 'NAND', s4: 'NAND' },
    },
    {
      id: '4-6', title: 'Ảnh trong gương', goal: 'Y = ¬(A ⊕ B)',
      brief: 'Vẫn khung mạch ấy. Đổi loại cổng thì hàm đổi thành XNOR.',
      ...diamond(), tray: ['NOR', 'NAND', 'NOR', 'OR', 'NOR', 'NAND', 'NOR'],
      solution: { s1: 'NOR', s2: 'NOR', s3: 'NOR', s4: 'NOR' },
    },

    /* ───────── V. Mạch số học ───────── */
    {
      id: '5-1', title: 'Bộ cộng nửa', goal: 'S = A ⊕ B,  C = A ∧ B',
      brief: 'Cộng hai bit: S là chữ số tổng, C là số nhớ. 1 + 1 = 10₂.',
      ...twoByTwo('S', 'C'), tray: ['OR', 'AND', 'NAND', 'XOR'], solution: { s1: 'XOR', s2: 'AND' },
    },
    {
      id: '5-2', title: 'Bộ cộng đầy đủ', goal: 'S = A ⊕ B ⊕ Cin,  Cout = AB ∨ Cin(A ⊕ B)',
      brief: 'Cộng ba bit: A, B và số nhớ Cin từ cột trước. Đây là một ô của mọi bộ cộng nhiều bit.',
      inputs: [I('Ci', 0, 'Cin'), I('A', 1), I('B', 2)],
      nodes: [
        N('s1', '?', ['A', 'B'], 1, 1), N('s2', '?', ['A', 'B'], 1, 2),
        N('s3', '?', ['Ci', 's1'], 2, -0.5), N('s4', '?', ['Ci', 's1'], 2, 0.25),
        N('s5', '?', ['s4', 's2'], 3, 1),
      ],
      outs: [O('S', 's3', -0.5), O('Co', 's5', 1, 'Cout')],
      tray: ['AND', 'XOR', 'NOR', 'OR', 'XOR', 'NAND', 'AND'],
      solution: { s1: 'XOR', s2: 'AND', s3: 'XOR', s4: 'AND', s5: 'OR' },
    },
    {
      id: '5-3', title: 'Bộ chọn kênh', goal: 'Y = S ? B : A',
      brief: 'S = 0 thì Y lấy A, S = 1 thì Y lấy B. Đây là câu lệnh if của phần cứng.',
      inputs: [I('A', 0), I('B', 1), I('S', 2)],
      nodes: [
        N('s1', '?', ['S'], 1, 2),
        N('s2', '?', ['A', 's1'], 2, 0.5), N('s3', '?', ['B', 'S'], 2, 1.25),
        N('s4', '?', ['s2', 's3'], 3, 0.875),
      ],
      outs: [O('Y', 's4', 0.875)],
      tray: ['AND', 'BUF', 'NAND', 'OR', 'NOT', 'AND'],
      solution: { s1: 'NOT', s2: 'AND', s3: 'AND', s4: 'OR' },
    },
    {
      id: '5-4', title: 'So sánh một bit', goal: 'A>B,  A=B,  A<B',
      brief: 'Ba đèn, luôn có đúng một đèn sáng: lớn hơn, bằng, nhỏ hơn.',
      inputs: [I('A', 0), I('B', 2)],
      nodes: [
        N('g1', 'NOT', ['B'], 1, 0.6), N('g2', 'NOT', ['A'], 1, 1.4),
        N('s1', '?', ['A', 'g1'], 2, 0), N('s2', '?', ['g2', 'B'], 2, 2),
        N('s3', '?', ['s1', 's2'], 3, 1),
      ],
      outs: [O('G', 's1', 0, 'A>B'), O('E', 's3', 1, 'A=B'), O('L', 's2', 2, 'A<B')],
      tray: ['OR', 'AND', 'NOR', 'NAND', 'AND', 'XOR'],
      solution: { s1: 'AND', s2: 'AND', s3: 'NOR' },
    },
    {
      id: '5-5', title: 'Bộ trừ nửa', goal: 'D = A ⊕ B,  Bo = ¬A ∧ B',
      brief: 'Tính A − B: D là hiệu, Bo là bit mượn (0 − 1 phải mượn).',
      inputs: [I('A', 0), I('B', 1)],
      nodes: [
        N('s1', '?', ['A', 'B'], 1, 0), N('s2', '?', ['A'], 1, 1.25),
        N('s3', '?', ['s2', 'B'], 2, 1.75),
      ],
      outs: [O('D', 's1', 0), O('Bo', 's3', 1.75)],
      tray: ['XNOR', 'NOT', 'AND', 'XOR', 'BUF', 'OR'],
      solution: { s1: 'XOR', s2: 'NOT', s3: 'AND' },
    },
    {
      id: '5-6', title: 'ALU tí hon', goal: 'Y = Op ? (A ⊕ B) : (A ∧ B)',
      brief: 'Một bit điều khiển Op chọn phép toán: 0 → AND, 1 → XOR. Tổng hợp mọi thứ đã học.',
      inputs: [I('A', 0), I('B', 1), I('Op', 2)],
      nodes: [
        N('s1', '?', ['A', 'B'], 1, 0), N('s2', '?', ['A', 'B'], 1, 1), N('s3', '?', ['Op'], 1, 2),
        N('s4', '?', ['s1', 's3'], 2, 0.25), N('s5', '?', ['s2', 'Op'], 2, 1.25),
        N('s6', '?', ['s4', 's5'], 3, 0.75),
      ],
      outs: [O('Y', 's6', 0.75)],
      tray: ['AND', 'OR', 'XOR', 'NOT', 'AND', 'NAND', 'BUF', 'AND', 'OR'],
      solution: { s1: 'AND', s2: 'XOR', s3: 'NOT', s4: 'AND', s5: 'AND', s6: 'OR' },
    },
  ];

  LEVELS.forEach((lv, i) => { lv.index = i; lv.chapter = Number(lv.id.split('-')[0]); });

  return { CHAPTERS, LEVELS };
});
