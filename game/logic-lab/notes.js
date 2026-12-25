/* =========================================================
   LOGIC LAB — SỔ TAY
   Mỗi màn mở một trang ghi chú: ý chính, công thức, ứng dụng thật.
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LogicNotes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    '1-1': {
      title: 'Cổng NOT — phủ định',
      body: 'Mạch số chỉ có hai mức: 0 (thấp) và 1 (cao). Cổng NOT lật mức này sang mức kia. Vòng tròn nhỏ ở đầu ra của ký hiệu chính là dấu "đảo" — bạn sẽ gặp lại nó trên NAND, NOR, XNOR.',
      formula: 'Y = ¬A   (còn viết A̅ hoặc A′)',
      use: 'Trong CMOS, NOT chỉ cần 2 transistor — là cổng rẻ nhất và nhanh nhất.',
    },
    '1-2': {
      title: 'Cổng AND — hội',
      body: 'AND giống hai công tắc mắc nối tiếp: dòng chỉ chạy khi cả hai cùng đóng. Trong đại số Boole nó đóng vai phép nhân: 1·1 = 1, còn lại bằng 0.',
      formula: 'Y = A ∧ B = A · B',
      use: 'Dùng làm "cổng cho phép": tín hiệu B chỉ đi qua khi A = 1 (masking, enable).',
    },
    '1-3': {
      title: 'Cổng OR — tuyển',
      body: 'OR giống hai công tắc mắc song song: chỉ cần một cái đóng là có dòng. Lưu ý OR trong logic là "hoặc bao hàm": cả hai cùng đúng thì vẫn đúng.',
      formula: 'Y = A ∨ B = A + B',
      use: 'Gộp nhiều nguồn báo động / ngắt (interrupt) vào chung một đường.',
    },
    '1-4': {
      title: 'Thứ tự và dấu ngoặc',
      body: 'Mỗi dòng của bảng chân trị có đầu ra 1 tương ứng với một tích (minterm) của các biến, có đảo hoặc không. Ở đây chỉ có một dòng ra 1: A = 0, B = 1 — nên hàm là ¬A ∧ B.',
      formula: 'Ưu tiên: ¬ trước, rồi ∧, cuối cùng ∨',
      use: 'Bộ giải mã địa chỉ chọn đúng một chip nhớ bằng các minterm như thế này.',
    },
    '1-5': {
      title: 'Tổng của các tích (SOP)',
      body: 'Mọi hàm logic đều viết được dưới dạng OR của nhiều nhóm AND. Đây là dạng chuẩn tắc tuyển — đọc thẳng từ bảng chân trị ra được, không cần sáng tạo.',
      formula: 'Y = (A ∧ B) ∨ C',
      use: 'Các mảng logic lập trình được (PLA, PAL) có cấu trúc đúng hai tầng AND → OR.',
    },
    '1-6': {
      title: 'Hàm đa số',
      body: 'Hàm đa số ba biến ra 1 khi có ít nhất hai đầu vào bằng 1. Nó có hai cách viết đối ngẫu nhau: tổng các tích, hoặc tích các tổng — khay cổng của màn này đủ cho cả hai.',
      formula: 'AB ∨ BC ∨ AC = (A ∨ B)(B ∨ C)(A ∨ C)',
      use: 'Hệ thống điều khiển máy bay dùng ba máy tính bỏ phiếu đa số để chịu lỗi (TMR). Đây cũng chính là hàm số nhớ của bộ cộng.',
    },

    '2-1': {
      title: 'NAND = AND + NOT',
      body: 'Ghép NOT sau AND cho ta NAND. Trong chip thật thì ngược lại: NAND mới là cổng tự nhiên của CMOS (4 transistor), còn AND phải làm bằng NAND rồi đảo thêm lần nữa (6 transistor).',
      formula: 'Y = ¬(A ∧ B)',
      use: 'Bộ nhớ flash NAND trong SSD và điện thoại lấy tên từ chính cổng này.',
    },
    '2-2': {
      title: 'Cổng NOR',
      body: 'NOR là OR có dấu đảo ở đầu ra: chỉ ra 1 khi mọi đầu vào đều 0. Cũng như NAND, nó là một cổng "gốc" trong CMOS.',
      formula: 'Y = ¬(A ∨ B)',
      use: 'Máy tính dẫn đường của tàu Apollo được dựng gần như hoàn toàn từ cổng NOR 3 đầu vào.',
    },
    '2-3': {
      title: 'Định luật De Morgan (1)',
      body: 'Phủ định của một hội bằng tuyển của các phủ định. Nói bằng lời: "không phải cả hai" nghĩa là "ít nhất một cái không".',
      formula: '¬(A ∧ B) = ¬A ∨ ¬B',
      use: 'Trong lập trình: !(a && b) viết lại thành !a || !b — trình biên dịch làm việc này suốt.',
    },
    '2-4': {
      title: 'Định luật De Morgan (2)',
      body: 'Vế đối ngẫu: phủ định của một tuyển bằng hội của các phủ định. Đẩy dấu đảo qua một cổng thì AND đổi thành OR và ngược lại — kỹ sư gọi là "đẩy bong bóng".',
      formula: '¬(A ∨ B) = ¬A ∧ ¬B   ⇒   A ∧ B = ¬(¬A ∨ ¬B)',
      use: 'Kỹ thuật bubble pushing dùng để đổi mạch AND/OR sang toàn NAND hoặc toàn NOR.',
    },
    '2-5': {
      title: 'Phép kéo theo',
      body: 'Mệnh đề "nếu A thì B" chỉ sai trong một trường hợp: A đúng mà B sai. Khi A sai, mệnh đề đúng một cách hiển nhiên — điều này hay gây bất ngờ lúc mới học logic.',
      formula: 'A → B = ¬A ∨ B',
      use: 'Nền tảng của chứng minh toán học, kiểm chứng hình thức và các ràng buộc trong SQL.',
    },
    '2-6': {
      title: 'Một hàm, nhiều mạch',
      body: 'Cùng một bảng chân trị có thể hiện thực bằng nhiều mạch khác nhau. Áp De Morgan lên cổng cuối: AND của hai tín hiệu đảo chính là NOR của hai tín hiệu gốc.',
      formula: '¬(AB) ∧ ¬C = ¬(AB ∨ C)',
      use: 'Công cụ tổng hợp logic chọn trong các mạch tương đương cái nào ít transistor và nhanh nhất.',
    },

    '3-1': {
      title: 'Cổng XOR',
      body: 'XOR ra 1 khi hai đầu vào khác nhau. Có thể xem nó là phép cộng không nhớ (cộng modulo 2), hoặc là "bộ phát hiện khác biệt".',
      formula: 'Y = A ⊕ B = A¬B ∨ ¬AB',
      use: 'Công tắc cầu thang hai chiều: bật/tắt đèn được từ cả hai đầu.',
    },
    '3-2': {
      title: 'Phân rã XOR',
      body: 'XOR không phải cổng nguyên thuỷ: nó là "OR nhưng loại trường hợp cả hai". Vì vậy XOR đắt hơn AND/OR — trong CMOS cần cỡ 8–12 transistor.',
      formula: 'A ⊕ B = (A ∨ B) ∧ ¬(A ∧ B)',
      use: 'Hiểu cấu tạo này giúp ước lượng độ trễ: XOR thường nằm trên đường tới hạn của bộ cộng.',
    },
    '3-3': {
      title: 'XNOR — phép tương đương',
      body: 'Đảo XOR cho ta XNOR: ra 1 khi hai bit bằng nhau. Ghép nhiều XNOR rồi AND tất cả lại là bộ so sánh bằng nhiều bit.',
      formula: 'A ≡ B = ¬(A ⊕ B)',
      use: 'So khớp tag trong bộ nhớ cache và bảng tra địa chỉ (CAM) của router.',
    },
    '3-4': {
      title: 'Bit chẵn lẻ (parity)',
      body: 'XOR của nhiều bit bằng 1 khi số bit 1 là lẻ. XOR có tính kết hợp và giao hoán, nên thứ tự ghép không quan trọng. Thú vị: nối hai XNOR liên tiếp cũng cho ra đúng hàm này.',
      formula: 'P = A ⊕ B ⊕ C',
      use: 'Bit parity trong UART, RAM ECC, và nguyên lý khôi phục dữ liệu của RAID 5.',
    },
    '3-5': {
      title: 'XOR là bộ đảo có điều khiển',
      body: 'Cố định một chân của XOR bằng 0 thì bit kia đi thẳng; bằng 1 thì bit kia bị đảo. XOR hai lần với cùng một khoá trả lại dữ liệu gốc.',
      formula: 'A ⊕ 0 = A,   A ⊕ 1 = ¬A,   (A ⊕ K) ⊕ K = A',
      use: 'Bộ cộng/trừ dùng chung một mạch (đảo B để trừ), và mã hoá dòng như one-time pad.',
    },
    '3-6': {
      title: 'Phát hiện bất đồng',
      body: 'Ba giá trị bằng nhau khi và chỉ khi A = B và B = C. Phủ định lại: có bất đồng khi A ≠ B hoặc B ≠ C. Không cần so A với C — tính bắc cầu lo phần đó.',
      formula: 'Y = (A ⊕ B) ∨ (B ⊕ C)',
      use: 'Giám sát cảm biến dự phòng: báo lỗi khi các kênh đo không khớp nhau.',
    },

    '4-1': {
      title: 'Bộ đảo từ NAND',
      body: 'Nối chung hai chân của NAND: ¬(A ∧ A) = ¬A. Luật luỹ đẳng A ∧ A = A làm phần còn lại. NOR chập chân cũng cho bộ đảo y hệt.',
      formula: '¬(A ∧ A) = ¬A',
      use: 'Bước đầu tiên để chứng minh NAND là "đầy đủ chức năng".',
    },
    '4-2': {
      title: 'AND từ hai NAND',
      body: 'NAND rồi đảo lại là AND — hai lần phủ định triệt tiêu nhau. Cổng thứ hai chỉ là bộ đảo được làm từ NAND chập chân.',
      formula: 'A ∧ B = ¬(¬(A ∧ B))',
      use: 'Thư viện cell chuẩn thực sự dựng AND theo cách này: NAND + inverter.',
    },
    '4-3': {
      title: 'OR từ ba NAND',
      body: 'Đảo từng đầu vào rồi NAND: theo De Morgan, ¬(¬A ∧ ¬B) = A ∨ B. Đã có NOT, AND, OR từ NAND — tức là mọi hàm logic đều dựng được chỉ bằng NAND.',
      formula: 'A ∨ B = ¬(¬A ∧ ¬B)',
      use: 'Tập {NAND} là đầy đủ chức năng (functionally complete) — định lý của Sheffer, 1913.',
    },
    '4-4': {
      title: 'Đối ngẫu: AND từ NOR',
      body: 'Đổi vai ∧ với ∨ và 0 với 1 trong một đẳng thức đúng, ta được một đẳng thức đúng khác. Mọi thứ NAND làm được, NOR cũng làm được.',
      formula: 'A ∧ B = ¬(¬A ∨ ¬B)',
      use: 'Nguyên lý đối ngẫu giúp chứng minh một được hai trong đại số Boole.',
    },
    '4-5': {
      title: 'XOR từ bốn NAND',
      body: 'Cổng đầu tính N = ¬(AB). Hai cổng giữa tính ¬(A·N) và ¬(B·N). Cổng cuối NAND chúng lại. Bốn cổng là số NAND 2 đầu vào tối thiểu để có XOR.',
      formula: 'A ⊕ B = ¬( ¬(A·N) · ¬(B·N) ),  N = ¬(A·B)',
      use: 'Mạch tích hợp họ 7400: một chip 7400 (bốn NAND) vừa đủ làm một XOR.',
    },
    '4-6': {
      title: 'XNOR từ bốn NOR',
      body: 'Giữ nguyên cách đi dây, thay mọi NAND bằng NOR thì hàm thu được là đối ngẫu của XOR — chính là XNOR. Cấu trúc mạch giống nhau, ý nghĩa đảo ngược.',
      formula: 'đối ngẫu của (A ⊕ B) là ¬(A ⊕ B)',
      use: 'Minh hoạ đẹp cho nguyên lý đối ngẫu ở mức mạch chứ không chỉ ở mức công thức.',
    },

    '5-1': {
      title: 'Bộ cộng nửa (half adder)',
      body: 'Cộng hai bit cho kết quả hai bit: tổng S và nhớ C. S là XOR (cộng không nhớ), C là AND (chỉ nhớ khi 1 + 1).',
      formula: 'S = A ⊕ B,   C = A ∧ B',
      use: 'Gọi là "nửa" vì nó chưa nhận được số nhớ từ cột bên phải.',
    },
    '5-2': {
      title: 'Bộ cộng đầy đủ (full adder)',
      body: 'Hai bộ cộng nửa nối tiếp cộng với một cổng OR gom số nhớ. Xếp n bộ cộng đầy đủ thành hàng, nhớ ra của cột này nối vào nhớ vào của cột kế — được bộ cộng n bit.',
      formula: 'S = A ⊕ B ⊕ Cin,   Cout = AB ∨ Cin(A ⊕ B)',
      use: 'Bộ cộng lan truyền nhớ (ripple-carry) — trái tim của mọi CPU.',
    },
    '5-3': {
      title: 'Bộ chọn kênh (multiplexer)',
      body: 'MUX 2:1 chọn một trong hai đầu vào dữ liệu theo bit điều khiển S. Hai cổng AND đóng vai "cửa", chỉ một cửa mở tại mỗi thời điểm, rồi OR gom lại.',
      formula: 'Y = (A ∧ ¬S) ∨ (B ∧ S)',
      use: 'Mọi câu lệnh if/else, mọi lựa chọn thanh ghi trong CPU đều thành MUX trong phần cứng.',
    },
    '5-4': {
      title: 'Bộ so sánh',
      body: 'A > B chỉ khi A = 1 và B = 0. A < B thì ngược lại. Bằng nhau là khi không cái nào lớn hơn — một cổng NOR trên hai kết quả kia.',
      formula: 'G = A¬B,   L = ¬AB,   E = ¬(G ∨ L)',
      use: 'Ghép tầng từ bit cao xuống bit thấp để so sánh số nhiều bit (lệnh CMP, sắp xếp).',
    },
    '5-5': {
      title: 'Bộ trừ nửa',
      body: 'Hiệu của hai bit vẫn là XOR — cộng và trừ modulo 2 trùng nhau. Chỉ có bit mượn là khác bit nhớ: phải mượn khi lấy 0 trừ 1.',
      formula: 'D = A ⊕ B,   Bo = ¬A ∧ B',
      use: 'CPU thật hiếm khi có bộ trừ riêng: nó cộng với số bù hai của B.',
    },
    '5-6': {
      title: 'ALU — bộ số học và logic',
      body: 'Tính sẵn mọi phép toán song song, rồi dùng MUX chọn kết quả theo mã lệnh. Bạn vừa dựng một ALU 1 bit, 2 phép toán. ALU thật chỉ rộng hơn và có nhiều phép hơn — ý tưởng không đổi.',
      formula: 'Y = (Op̅ ∧ (A ∧ B)) ∨ (Op ∧ (A ⊕ B))',
      use: 'Từ đây tới một CPU hoàn chỉnh chỉ còn thiếu bộ nhớ và bộ điều khiển. Chúc mừng bạn đã hoàn thành sổ thí nghiệm!',
    },
  };
});
