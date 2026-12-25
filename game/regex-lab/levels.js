/* =========================================================
   REGEX LAB — LEVELS
   Mỗi màn: hai danh sách chuỗi (pos = phải khớp, neg = không được khớp),
   kiểu chấm (mode), lời giải mẫu, mức chuẩn về độ dài (par) và ba gợi ý.

   mode: 'part'  khớp ở đâu đó trong chuỗi
         'full'  khớp trọn chuỗi
         'exact' các đoạn khớp phải trùng đúng phần đánh dấu «…» trong pos
   traps: những biểu thức "ngây thơ" mà màn này cố ý chặn — checker bảo đảm
          chúng KHÔNG giải được màn.
   accept: lời giải khác được chủ ý chấp nhận dù trông "tầm thường" (ví dụ \D).
   Kiểm tra bằng: node tools/check-regex-levels.js
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RegexLevels = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CHAPTERS = [
    { n: 1, roman: 'I', title: 'Ký tự và lớp ký tự', sub: 'Chữ khớp chữ, dấu chấm, và ngoặc vuông.', tokens: ['abc', '.', '[abc]', '[a-z]', '[^a]'] },
    { n: 2, roman: 'II', title: 'Lượng từ', sub: 'Lặp bao nhiêu lần thì vừa.', tokens: ['*', '+', '?', '{n}', '{n,m}'] },
    { n: 3, roman: 'III', title: 'Neo, lựa chọn, nhóm', sub: 'Khớp ở đâu, cái này hay cái kia, gom lại thành khối.', tokens: ['^', '$', 'a|b', '( )'] },
    { n: 4, roman: 'IV', title: 'Ký hiệu tắt và tính tham lam', sub: 'Thoát ký tự, lớp viết gọn, ranh giới từ, tham và lười.', tokens: ['\\.', '\\d', '\\w', '\\s', '\\b', '*?'] },
    { n: 5, roman: 'V', title: 'Ra thực địa', sub: 'Nhìn trước, nhìn sau, tham chiếu ngược và các mẫu kiểm tra dữ liệu.', tokens: ['(?=)', '(?!)', '(?<=)', '\\1'] },
  ];

  const LEVELS = [
    /* ===== I · Ký tự và lớp ký tự ===== */
    {
      id: '1-1', ch: 1, title: 'Chữ nào khớp chữ nấy', mode: 'part',
      brief: 'Lọc ra những dòng log có chứa mức ERROR (viết hoa).',
      pos: ['ERROR disk full', '03:12 ERROR timeout', 'level=ERROR'],
      neg: ['WARN retry 2', 'INFO started', 'DEBUG cache miss', 'error in lowercase'],
      solution: 'ERROR', par: 5,
      traps: ['error', 'E'],
      hints: [
        'Một chữ cái bình thường trong biểu thức chỉ khớp với chính nó.',
        'Biểu thức phân biệt hoa và thường: E khác e.',
        'Gõ nguyên từ cần tìm, viết hoa cả năm chữ.',
      ],
    },
    {
      id: '1-2', ch: 1, title: 'Dấu chấm vạn năng', mode: 'full',
      brief: 'Tên máy có đúng một ký tự bất kỳ nằm giữa dấu gạch và số 1.',
      pos: ['node-a1', 'node-b1', 'node-71', 'node-_1'],
      neg: ['node-1', 'node-ab1', 'node-a2', 'mode-a1'],
      solution: 'node-.1', par: 7,
      traps: ['node-a1', 'node-1'],
      hints: [
        'Phần đầu và phần cuối của bốn tên giống hệt nhau — chỉ một vị trí thay đổi.',
        'Dấu chấm . khớp đúng một ký tự bất kỳ.',
        'Viết phần cố định, đặt một dấu chấm vào chỗ thay đổi, rồi số 1.',
      ],
    },
    {
      id: '1-3', ch: 1, title: 'Một trong số này', mode: 'full',
      brief: 'Chỉ nhận ba cổng nối tiếp tty0, tty1 và tty2.',
      pos: ['tty0', 'tty1', 'tty2'],
      neg: ['tty3', 'tty9', 'ttyS', 'tty', 'tty01'],
      solution: 'tty[012]', par: 8,
      traps: ['tty.', 'tty'],
      hints: [
        'Dấu chấm ở đây quá rộng: nó nhận cả tty3 và ttyS.',
        'Ngoặc vuông [ ] liệt kê các ký tự được phép ở một vị trí.',
        'Cả cụm [ ] chỉ khớp một ký tự: đặt 0, 1, 2 vào trong.',
      ],
    },
    {
      id: '1-4', ch: 1, title: 'Từ đâu tới đâu', mode: 'full',
      brief: 'Toạ độ ô: một chữ hoa từ A đến F, theo sau là một chữ số.',
      pos: ['A1', 'C7', 'F0', 'B9'],
      neg: ['G1', 'a1', 'A', '1A', 'Ax', 'A10'],
      solution: '[A-F][0-9]', par: 10,
      traps: ['[A-F].', '..', '[A-Z][0-9]'],
      hints: [
        'Liệt kê từng ký tự thì dài. Trong ngoặc vuông có cách viết một khoảng.',
        'Dấu gạch giữa hai ký tự trong [ ] nghĩa là "từ … đến …", ví dụ [a-z].',
        'Cần hai lớp ký tự đứng liền nhau: một cho chữ, một cho số.',
      ],
    },
    {
      id: '1-5', ch: 1, title: 'Trừ những ký tự này', mode: 'part',
      brief: 'Mã đơn hàng chỉ được gồm chữ số. Tìm những mã bị lẫn ký tự lạ.',
      pos: ['4521x', '45 21', '45-21', 'O451'],
      neg: ['4521', '0007', '90210'],
      solution: '[^0-9]', par: 6,
      accept: ['\\D', '\\D+'],
      traps: ['[a-z]', '[0-9]'],
      hints: [
        'Đừng mô tả mã đúng. Hãy đi tìm một ký tự làm mã sai.',
        'Dấu ^ đặt ngay sau dấu [ sẽ đảo lớp: khớp mọi ký tự KHÔNG nằm trong danh sách.',
        'Lớp cần đảo là khoảng chữ số 0-9.',
      ],
    },
    {
      id: '1-6', ch: 1, title: 'Ôn tập: tên máy chủ', mode: 'full',
      brief: 'Tên hợp lệ: srv-, rồi một chữ trong a đến c, rồi một chữ số.',
      pos: ['srv-a1', 'srv-c9', 'srv-b4'],
      neg: ['srv-d1', 'srv-a', 'srv-aa', 'srv_a1', 'SRV-a1', 'srv-ax'],
      solution: 'srv-[a-c][0-9]', par: 14,
      traps: ['srv-..', 'srv-[a-c].', '....[a-c][0-9]'],
      hints: [
        'Chia tên thành ba phần: phần cố định, một chữ, một số.',
        'Phần cố định viết nguyên văn. Hai phần sau mỗi phần là một lớp ký tự.',
        'Chữ nằm trong khoảng a-c, số nằm trong khoảng 0-9.',
      ],
    },

    /* ===== II · Lượng từ ===== */
    {
      id: '2-1', ch: 2, title: 'Dấu sao: bao nhiêu cũng được', mode: 'full',
      brief: 'Mũi tên: bao nhiêu dấu gạch cũng được — kể cả không có — rồi kết thúc bằng >.',
      pos: ['>', '->', '--->', '------>'],
      neg: ['-', '>>', '->-', '=>', '-->>'],
      solution: '-*>', par: 3,
      traps: ['.*>', '->', '-+>'],
      hints: [
        'Số dấu gạch thay đổi từ 0 tới rất nhiều.',
        'Dấu * đứng sau một ký tự nghĩa là: lặp ký tự đó 0 lần hoặc nhiều lần.',
        'Dấu gạch, dấu sao, rồi dấu lớn hơn.',
      ],
    },
    {
      id: '2-2', ch: 2, title: 'Dấu cộng: ít nhất một', mode: 'full',
      brief: 'Tham số id= phải có ít nhất một chữ số theo sau, và chỉ chữ số.',
      pos: ['id=7', 'id=42', 'id=90210'],
      neg: ['id=', 'id=x', 'id=4x', 'pid=7', 'id=-1'],
      solution: 'id=[0-9]+', par: 9,
      traps: ['id=[0-9]*', 'id=.+', 'id=[0-9]'],
      hints: [
        'Dùng dấu * ở đây sẽ nhận nhầm "id=" — vì 0 lần cũng tính.',
        'Dấu + giống dấu * nhưng đòi ít nhất một lần.',
        'Lượng từ áp lên cả một lớp ký tự: [0-9] rồi dấu +.',
      ],
    },
    {
      id: '2-3', ch: 2, title: 'Dấu hỏi: có cũng được, không cũng được', mode: 'full',
      brief: 'Tên bảng mã viết kiểu nào cũng gặp: có gạch hoặc không gạch.',
      pos: ['utf8', 'utf-8'],
      neg: ['utf--8', 'utf16', 'utf_8', 'utf-16', 'utf 8'],
      solution: 'utf-?8', par: 6,
      traps: ['utf-*8', 'utf.?8', 'utf8'],
      hints: [
        'Hai chuỗi chỉ khác nhau ở một dấu gạch có thể vắng mặt.',
        'Dấu ? đứng sau một ký tự nghĩa là: ký tự đó xuất hiện 0 hoặc 1 lần.',
        'Đặt dấu ? ngay sau dấu gạch.',
      ],
    },
    {
      id: '2-4', ch: 2, title: 'Đúng n lần', mode: 'full',
      brief: 'Mã màu dạng đầy đủ: dấu # và đúng sáu chữ số hệ 16 viết thường.',
      pos: ['#1a2b3c', '#000000', '#ff8800'],
      neg: ['#fff', '#1a2b3', '#1a2b3c4', '1a2b3c', '#1a2b3g'],
      solution: '#[0-9a-f]{6}', par: 12,
      traps: ['#.{6}', '#[0-9a-f]+', '#[0-9a-f]*'],
      hints: [
        'Chữ số hệ 16 gồm 0–9 và a–f. Một lớp ký tự chứa được nhiều khoảng liền nhau.',
        'Ngoặc nhọn {n} lặp phần đứng trước đúng n lần.',
        'Sau dấu # là lớp [0-9a-f], rồi {6}.',
      ],
    },
    {
      id: '2-5', ch: 2, title: 'Từ n tới m lần', mode: 'full',
      brief: 'Tên đăng nhập: chỉ chữ thường và chữ số, dài từ 3 đến 8 ký tự.',
      pos: ['abc', 'deploy', 'k8snode1'],
      neg: ['ab', 'kubernetes', 'Abc', 'a-b', 'root user'],
      solution: '[a-z0-9]{3,8}', par: 13,
      traps: ['[a-z0-9]+', '.{3,8}', '[a-z0-9]{3}'],
      hints: [
        'Có hai điều kiện: ký tự được phép, và độ dài.',
        'Ngoặc nhọn nhận hai số: {n,m} nghĩa là từ n đến m lần.',
        'Lớp gồm hai khoảng a-z và 0-9, lặp {3,8}.',
      ],
    },
    {
      id: '2-6', ch: 2, title: 'Ôn tập: khoảng thời gian', mode: 'full',
      brief: 'Thời lượng trong cấu hình: một hay nhiều chữ số, rồi đơn vị s hoặc ms.',
      pos: ['5s', '30s', '120ms', '7ms'],
      neg: ['s', '5', '5m', '5 s', 'ms', '5ss', '1.5s'],
      solution: '[0-9]+m?s', par: 9,
      traps: ['.+m?s', '[0-9]+ms', '[0-9]*m?s', '[0-9]+s'],
      hints: [
        'Hai đơn vị s và ms chỉ khác nhau ở chữ m.',
        'Phần số cần ít nhất một chữ số; chữ m thì có thể có hoặc không.',
        'Ghép: [0-9] với dấu +, chữ m với dấu ?, rồi chữ s.',
      ],
    },

    /* ===== III · Neo, lựa chọn, nhóm ===== */
    {
      id: '3-1', ch: 3, title: 'Neo đầu chuỗi', mode: 'part',
      brief: 'Chỉ lấy những dòng BẮT ĐẦU bằng ERROR, không phải dòng chỉ nhắc tới nó.',
      pos: ['ERROR db down', 'ERROR 502 upstream', 'ERROR'],
      neg: ['no ERROR here', '[ERROR] wrapped', ' ERROR after space', 'WARN: ERROR rate high'],
      solution: '^ERROR', par: 6,
      traps: ['ERROR', 'ERROR '],
      hints: [
        'Từ ERROR có mặt trong mọi dòng. Khác nhau là ở vị trí của nó.',
        'Dấu ^ không khớp ký tự nào — nó khớp vị trí đầu chuỗi.',
        'Đặt ^ trước từ cần tìm.',
      ],
    },
    {
      id: '3-2', ch: 3, title: 'Neo cuối chuỗi', mode: 'part',
      brief: 'Tìm những tên tệp KẾT THÚC bằng py.',
      pos: ['main.py', 'utils/io.py', 'a.py'],
      neg: ['main.pyc', 'py.typed', 'setup.py.bak', 'python3'],
      solution: 'py$', par: 3,
      traps: ['py', '^py', '.py'],
      hints: [
        'Hai chữ py xuất hiện trong mọi chuỗi. Hãy để ý nó đứng ở đâu.',
        'Dấu $ khớp vị trí cuối chuỗi, tương tự như ^ khớp vị trí đầu.',
        'Viết py rồi đặt $ ở sau.',
      ],
    },
    {
      id: '3-3', ch: 3, title: 'Cái này hoặc cái kia', mode: 'full',
      brief: 'API chỉ nhận ba phương thức: GET, POST và PUT.',
      pos: ['GET', 'POST', 'PUT'],
      neg: ['GETS', 'POT', 'get', 'PATCH', 'GETPUT'],
      solution: 'GET|POST|PUT', par: 12,
      traps: ['[GP][EOU]S?T', '[A-Z]+', 'GET|POST'],
      hints: [
        'Ba từ không có chung khuôn mẫu rõ ràng — đừng cố ép vào lớp ký tự.',
        'Dấu | nghĩa là "hoặc": bên trái hoặc bên phải.',
        'Viết cả ba từ, ngăn nhau bằng dấu |.',
      ],
    },
    {
      id: '3-4', ch: 3, title: 'Nhóm lại rồi lặp', mode: 'full',
      brief: 'Đường dẫn tuyệt đối: một hay nhiều đoạn, mỗi đoạn là dấu / theo sau bởi chữ thường.',
      pos: ['/usr', '/usr/bin', '/usr/local/bin'],
      neg: ['usr', '/usr/', '//usr', '/', 'usr/bin'],
      solution: '(/[a-z]+)+', par: 10,
      traps: ['/[a-z]+', '[/a-z]+', '/[a-z/]+'],
      hints: [
        'Một đoạn đường dẫn trông như /usr: dấu gạch chéo rồi vài chữ thường.',
        'Lượng từ chỉ áp lên phần đứng ngay trước nó. Muốn lặp cả một cụm, hãy bọc cụm đó trong ( ).',
        'Bọc "/ và [a-z]+" trong ngoặc tròn, rồi thêm dấu + cho cả nhóm.',
      ],
    },
    {
      id: '3-5', ch: 3, title: 'Nhóm để khoanh vùng lựa chọn', mode: 'full',
      brief: 'Địa chỉ nội bộ: giao thức http, https hoặc ftp, rồi :// và tên máy viết thường.',
      pos: ['http://localhost', 'https://localhost', 'ftp://files'],
      neg: ['ssh://host', 'http:/localhost', 'https//x', 'httpss://x', '://x', 'ftps://files'],
      solution: '(https?|ftp)://[a-z]+', par: 21,
      traps: ['[a-z]+://[a-z]+', '(ht|f)tps?://[a-z]+', 'https?|ftp://[a-z]+'],
      hints: [
        'Phần giao thức là một lựa chọn; phần ://tên-máy thì chung cho mọi trường hợp.',
        'Dấu | tách cả biểu thức làm đôi. Muốn nó chỉ tách một phần, hãy đặt lựa chọn trong ( ).',
        'Trong nhóm: https? hoặc ftp. Sau nhóm: :// rồi [a-z]+.',
      ],
    },
    {
      id: '3-6', ch: 3, title: 'Ôn tập: dòng cấu hình', mode: 'part',
      brief: 'Tìm những dòng đặt biến PORT hoặc HOST: tên biến đứng đầu dòng, liền sau là dấu =.',
      pos: ['PORT=8080', 'HOST=local', 'PORT=1'],
      neg: ['MYPORT=80', 'HOST =x', '# HOST=x', 'PORTS=1', 'host=x'],
      solution: '^(PORT|HOST)=', par: 13,
      traps: ['PORT|HOST', '^PORT|HOST=', '(PORT|HOST)=', '^(PORT|HOST)'],
      hints: [
        'Ba yêu cầu: đứng đầu dòng, là một trong hai tên, và dấu = đi liền.',
        'Nếu viết ^PORT|HOST= thì dấu | chia thành "^PORT" hoặc "HOST=". Cần ngoặc tròn.',
        'Neo ^, nhóm (PORT|HOST), rồi dấu =.',
      ],
    },

    /* ===== IV · Ký hiệu tắt và tính tham lam ===== */
    {
      id: '4-1', ch: 4, title: 'Chữ số viết gọn', mode: 'full',
      brief: 'Mã ticket: ba chữ hoa, dấu gạch, đúng bốn chữ số.',
      pos: ['TKT-0042', 'BUG-1300', 'OPS-0007'],
      neg: ['TKT-42', 'tkt-0042', 'TKT_0042', 'TKT-00421', 'T1T-0042', 'TKT-O042'],
      solution: '[A-Z]{3}-\\d{4}', par: 14,
      traps: ['\\w{3}-\\d{4}', '[A-Z]+-\\d+', '.{3}-.{4}'],
      hints: [
        'Bạn đã biết viết [0-9]. Có một ký hiệu ngắn hơn cho đúng lớp đó.',
        '\\d (digit) tương đương [0-9]. Lượng từ dùng với nó như với mọi lớp ký tự.',
        'Ba chữ hoa: [A-Z]{3}. Dấu gạch. Bốn chữ số: \\d{4}.',
      ],
    },
    {
      id: '4-2', ch: 4, title: 'Ký tự từ và khoảng trắng', mode: 'full',
      brief: 'Dòng "khoá = giá trị": hai bên là một từ, quanh dấu = có thể có khoảng trắng tuỳ ý.',
      pos: ['name=app', 'name = app', 'retries  =  3', 'max_conn =10'],
      neg: ['name=', '=app', 'name = my app', 'na me=app', 'name==app'],
      solution: '\\w+\\s*=\\s*\\w+', par: 14,
      traps: ['\\w+=\\w+', '.+=.+', '\\w+ = \\w+'],
      hints: [
        '\\w khớp một "ký tự từ": chữ cái, chữ số hoặc dấu gạch dưới.',
        '\\s khớp một ký tự khoảng trắng. Khoảng trắng ở đây có thể có 0, 1 hay nhiều.',
        'Từ, khoảng trắng tuỳ ý, dấu =, khoảng trắng tuỳ ý, từ.',
      ],
    },
    {
      id: '4-3', ch: 4, title: 'Thoát ký tự đặc biệt', mode: 'full',
      brief: 'Email dạng giản lược: tên @ miền . đuôi — mỗi phần là một từ.',
      pos: ['dev@site.io', 'a_b@mail.com', 'ops2@corp.vn'],
      neg: ['dev@site', '@site.io', 'dev@site-io', 'dev@@site.io', 'dev@site.', 'dev site@x.io'],
      solution: '\\w+@\\w+\\.\\w+', par: 12,
      traps: ['\\w+@\\w+.\\w+', '.+@.+', '\\w+@\\w+'],
      hints: [
        'Thử \\w+@\\w+.\\w+ xem: nó nhận cả "dev@site" và "dev@site-io". Vì sao?',
        'Dấu chấm trần khớp MỌI ký tự. Muốn khớp đúng một dấu chấm, đặt \\ ở trước.',
        'Ba cụm \\w+, ngăn bởi @ và \\.',
      ],
    },
    {
      id: '4-4', ch: 4, title: 'Ranh giới từ', mode: 'part',
      brief: 'Tìm từ "log" đứng riêng — không tính login, blog, catalog hay logs.',
      pos: ['tail the log', 'log rotated', 'app.log saved', '[log] ready'],
      neg: ['login failed', 'blog post', 'catalog v2', 'logs/ is full'],
      solution: '\\blog\\b', par: 7,
      traps: ['log', 'log\\b', '\\blog', ' log '],
      hints: [
        'Thêm dấu cách hai bên không ổn: "log" có thể đứng đầu chuỗi hoặc sát dấu chấm.',
        '\\b khớp vị trí ranh giới giữa một ký tự từ (\\w) và một ký tự không phải từ, hoặc mép chuỗi.',
        'Kẹp từ cần tìm giữa hai \\b.',
      ],
    },
    {
      id: '4-5', ch: 4, title: 'Tham lam: ăn nhiều nhất có thể', mode: 'exact',
      brief: 'Bắt đúng phần thư mục của đường dẫn — tới hết dấu / cuối cùng.',
      pos: ['«/var/log/»app.log', '«/etc/»hosts', '«/usr/local/bin/»node'],
      neg: ['README', 'notes.txt'],
      solution: '.*/', par: 3,
      traps: ['.*?/', '.*', '/'],
      hints: [
        'Phần cần bắt luôn kết thúc ở dấu / CUỐI CÙNG của chuỗi.',
        'Lượng từ * vốn tham lam: nó ăn nhiều nhất có thể, rồi mới nhả dần ra cho phần sau khớp.',
        'Bất kỳ ký tự nào, lặp tuỳ ý, rồi một dấu /.',
      ],
    },
    {
      id: '4-6', ch: 4, title: 'Lười: dừng sớm nhất có thể', mode: 'exact',
      brief: 'Bắt từng thẻ riêng lẻ — mỗi cặp < > là một đoạn khớp.',
      pos: ['«<b>»bold«</b>»', '«<i>»x«</i>» and «<br>»', '«<a>»«<b>»'],
      neg: ['if a < b', '2 > 1'],
      solution: '<.*?>', par: 7,
      traps: ['<.*>', '<.>', '<.*?'],
      hints: [
        'Thử <.*> trước: nó nuốt từ dấu < đầu tiên tới dấu > cuối cùng.',
        'Thêm ? ngay sau một lượng từ biến nó thành "lười": khớp ít nhất có thể.',
        'Dấu <, rồi .*? (lười), rồi dấu >.',
      ],
    },

    /* ===== V · Ra thực địa ===== */
    {
      id: '5-1', ch: 5, title: 'Nhìn trước', mode: 'exact',
      brief: 'Bắt con số đứng ngay trước đơn vị ms — chỉ con số, không lấy chữ ms.',
      pos: ['took «120»ms', 'p99=«45»ms p50=«7»ms', '«300»ms budget'],
      neg: ['retry 3 times', 'port 8080', '5s timeout', 'ms only'],
      solution: '\\d+(?=ms)', par: 9,
      traps: ['\\d+ms', '\\d+', '\\d*(?=ms)'],
      hints: [
        'Viết \\d+ms thì chữ ms bị tính vào đoạn khớp. Cần "nhìn" mà không "ăn".',
        '(?=…) là phép nhìn trước: kiểm tra phần phía sau có khớp … hay không, nhưng không tiêu thụ ký tự.',
        'Một hay nhiều chữ số, theo sau là (?=ms).',
      ],
    },
    {
      id: '5-2', ch: 5, title: 'Nhìn trước phủ định', mode: 'full',
      brief: 'Nhận mọi tên máy, trừ những tên bắt đầu bằng tiền tố tmp- .',
      pos: ['api-1', 'db-main', 'cache-2', 'tls-proxy', 'tmpfs-3'],
      neg: ['tmp-1', 'tmp-db', 'tmp-', 'tmp-cache-2'],
      solution: '(?!tmp-).+', par: 10,
      traps: ['[^t].*', '.+', '(?!tmp).+', '[^t][^m][^p].*'],
      hints: [
        'Lớp phủ định [^t] không đủ: tls-proxy và tmpfs-3 vẫn phải được nhận.',
        '(?!…) là nhìn trước phủ định: chỉ cho đi tiếp nếu phần phía sau KHÔNG khớp … .',
        'Đặt (?!tmp-) ở đầu, rồi .+ để khớp cả tên.',
      ],
    },
    {
      id: '5-3', ch: 5, title: 'Nhìn sau', mode: 'exact',
      brief: 'Bắt con số đứng ngay sau dấu = — không lấy dấu =.',
      pos: ['timeout=«30»', 'port=«8080» retries=«3»', 'x=«1»'],
      neg: ['timeout: 30', '#31 merged', 'v=abc'],
      solution: '(?<==)\\d+', par: 9,
      traps: ['=\\d+', '\\d+', '(?==)\\d+'],
      hints: [
        'Lần này điều kiện nằm ở phía TRƯỚC con số.',
        '(?<=…) là phép nhìn sau: kiểm tra phần đứng ngay trước vị trí hiện tại, không tiêu thụ ký tự.',
        '(?<==) — nhìn sau thấy dấu = — rồi \\d+.',
      ],
    },
    {
      id: '5-4', ch: 5, title: 'Tham chiếu ngược', mode: 'full',
      brief: 'Chuỗi ký tự hợp lệ: mở bằng dấu nháy nào thì đóng bằng đúng dấu nháy đó.',
      pos: ['"ok"', "'ok'", '"it\'s"', '\'say "hi"\''],
      neg: ['"ok\'', '\'ok"', 'ok', '"ok', 'ok"'],
      solution: '(["\']).*\\1', par: 10,
      traps: ['["\'].*["\']', '".*"', '.*'],
      hints: [
        'Lớp ["\'] ở cả hai đầu sẽ nhận nhầm cặp nháy lệch nhau.',
        'Ngoặc tròn ghi nhớ đoạn nó khớp. \\1 khớp lại ĐÚNG đoạn văn bản mà nhóm số 1 đã bắt.',
        'Bắt dấu nháy mở trong một nhóm, rồi .* và \\1.',
      ],
    },
    {
      id: '5-5', ch: 5, title: 'Ngày tháng ISO', mode: 'full',
      brief: 'Ngày dạng YYYY-MM-DD: tháng từ 01 đến 12, ngày từ 01 đến 31.',
      pos: ['2026-01-31', '1999-12-01', '2024-02-29', '2024-10-20'],
      neg: ['2026-13-01', '2026-00-10', '2026-01-32', '2026-01-00', '2026-1-5', '26-01-31', '2026/01/31'],
      solution: '\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])', par: 45,
      traps: ['\\d{4}-\\d\\d-\\d\\d', '\\d{4}-[01]\\d-[0-3]\\d', '\\d+-\\d+-\\d+'],
      hints: [
        'Regex không biết so sánh số. "Từ 01 đến 12" phải được tả bằng hình dạng chữ số.',
        'Tháng: 0 rồi 1–9, hoặc 1 rồi 0–2. Ngày: 0 rồi 1–9, hoặc 1–2 rồi số bất kỳ, hoặc 3 rồi 0–1.',
        'Khung: \\d{4}-(tháng)-(ngày), mỗi ngoặc là một lựa chọn bằng dấu |.',
      ],
    },
    {
      id: '5-6', ch: 5, title: 'Tổng kết: dòng log', mode: 'full',
      brief: 'Dòng log chuẩn: ngày, giờ:phút:giây, mức INFO / WARN / ERROR, rồi nội dung — cách nhau một dấu cách.',
      pos: ['2026-03-01 12:00:05 ERROR db timeout', '2026-03-01 12:00:09 WARN retry 2', '2025-12-31 23:59:59 INFO started'],
      neg: ['2026-03-01 12:00:05 DEBUG cache', '2026-03-01 12:00 ERROR db', '12:00:05 ERROR db timeout', '2026-03-01 12:00:05 ERROR', '2026-03-01T12:00:05 INFO ok'],
      solution: '\\d{4}(-\\d\\d){2} (\\d\\d:){2}\\d\\d (INFO|WARN|ERROR) .+', par: 52,
      traps: ['.+ (INFO|WARN|ERROR) .+', '.+', '\\d{4}(-\\d\\d){2} (\\d\\d:){2}\\d\\d (INFO|WARN|ERROR)'],
      hints: [
        'Chia dòng thành bốn trường cách nhau một dấu cách, rồi viết từng trường một.',
        'Ngày: \\d{4} và hai cụm "-\\d\\d". Giờ: hai cụm "\\d\\d:" rồi \\d\\d. Nhóm kèm {2} giúp khỏi lặp tay.',
        'Mức log là một lựa chọn trong ngoặc tròn; nội dung là .+ ở cuối.',
      ],
    },
  ];

  LEVELS.forEach((lv, i) => { lv.index = i; });

  return { CHAPTERS, LEVELS };
});
