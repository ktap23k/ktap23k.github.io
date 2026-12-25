/* =========================================================
   REGEX LAB — SỔ TAY
   Mỗi màn mở một trang: định nghĩa (body), cú pháp (syntax), ví dụ (example),
   ứng dụng thật (use) và bẫy thường gặp (pitfall).
   Đoạn nằm giữa hai dấu ` được hiển thị dạng mã. Cú pháp theo JavaScript
   (ECMAScript) — chỗ nào các ngôn ngữ khác xử lý khác đi thì có ghi rõ.
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RegexNotes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    /* ===== I ===== */
    '1-1': {
      title: 'Ký tự thường — khớp nguyên văn',
      body: 'Biểu thức chính quy (regular expression, regex) là một mẫu mô tả một tập hợp chuỗi. Mẫu đơn giản nhất là một dãy ký tự thường: mỗi ký tự chỉ khớp với chính nó, theo đúng thứ tự. Bộ máy regex dò chuỗi từ trái sang phải và dừng ở vị trí đầu tiên mà cả mẫu khớp được.',
      syntax: 'ERROR      khớp đúng năm ký tự E, R, R, O, R liền nhau',
      example: '`ERROR` khớp trong `level=ERROR` nhưng không khớp trong `error` — mặc định regex phân biệt hoa thường.',
      use: 'Đây chính là việc `grep ERROR app.log` làm: lọc những dòng có chứa một chuỗi con.',
      pitfall: 'Khớp chuỗi con không phải khớp cả từ: `ERROR` cũng khớp trong `ERRORS` hay `NO_ERROR`. Muốn bỏ phân biệt hoa thường, dùng cờ `i` (`/error/i`) thay vì liệt kê mọi kiểu viết.',
    },
    '1-2': {
      title: 'Dấu chấm — một ký tự bất kỳ',
      body: 'Dấu chấm là ký tự đại diện: nó khớp đúng một ký tự, là ký tự gì cũng được, trừ ký tự xuống dòng. Nó luôn "tiêu thụ" một ký tự — không có ký tự nào ở vị trí đó thì không khớp.',
      syntax: '.          một ký tự bất kỳ (trừ xuống dòng)\nnode-.1    "node-", một ký tự, rồi "1"',
      example: '`node-.1` khớp `node-a1`, `node-71`, `node-_1`; không khớp `node-1` (thiếu một ký tự) hay `node-ab1` (thừa một ký tự).',
      use: 'Dùng khi một vị trí thực sự không quan trọng, ví dụ `v.` cho v1, v2, vA.',
      pitfall: 'Dấu chấm rộng hơn bạn nghĩ: `1.5` khớp cả `1x5` và `125`. Muốn một dấu chấm thật thì phải viết `\\.`. Ngoài ra `.` không khớp xuống dòng trừ khi bật cờ `s` (dotAll).',
    },
    '1-3': {
      title: 'Lớp ký tự [ ]',
      body: 'Ngoặc vuông định nghĩa một lớp ký tự: một tập các ký tự được phép tại MỘT vị trí. Dù trong ngoặc có bao nhiêu ký tự, cả cụm vẫn chỉ khớp đúng một ký tự của chuỗi.',
      syntax: '[012]      một ký tự: 0, 1 hoặc 2\ntty[012]   tty0, tty1 hoặc tty2',
      example: '`[aeiou]` khớp một nguyên âm. `gr[ae]y` khớp cả `gray` lẫn `grey`.',
      use: 'Chấp nhận vài biến thể ở một vị trí: `[Yy]es`, `[,;]` cho dấu phân cách.',
      pitfall: 'Thứ tự và sự lặp lại trong lớp không có ý nghĩa: `[012]`, `[210]` và `[0012]` là một. Và `[abc]` không khớp chuỗi "abc" — nó chỉ khớp một trong ba chữ.',
    },
    '1-4': {
      title: 'Khoảng trong lớp ký tự',
      body: 'Trong ngoặc vuông, dấu gạch nối giữa hai ký tự biểu thị một khoảng liên tục theo thứ tự mã ký tự (Unicode/ASCII). Một lớp có thể chứa nhiều khoảng và nhiều ký tự lẻ cùng lúc.',
      syntax: '[A-F]         một chữ hoa từ A đến F\n[0-9]         một chữ số\n[a-zA-Z0-9_]  chữ, số hoặc gạch dưới',
      example: '`[A-F][0-9]` khớp `C7`; không khớp `G1` (ngoài khoảng) hay `a1` (chữ thường có mã khác).',
      use: 'Chữ số hệ 16: `[0-9a-fA-F]`. Một ký tự định danh: `[A-Za-z_]`.',
      pitfall: 'Khoảng đi theo bảng mã chứ không theo "bảng chữ cái": `[A-z]` chứa cả `[`, `\\`, `]`, `^`, `_` và dấu huyền vì chúng nằm giữa Z và a. Chữ có dấu như `ế`, `ơ` cũng không nằm trong `[a-z]`. Muốn một dấu gạch nối thật trong lớp, đặt nó ở đầu hoặc cuối: `[a-z-]`.',
    },
    '1-5': {
      title: 'Lớp phủ định [^ ]',
      body: 'Dấu mũ đặt NGAY SAU dấu mở ngoặc vuông đảo ngược lớp: khớp một ký tự bất kỳ không thuộc danh sách. Đây vẫn là phép khớp một ký tự — phải có một ký tự để khớp.',
      syntax: '[^0-9]     một ký tự không phải chữ số\n[^,]       một ký tự không phải dấu phẩy',
      example: 'Tìm `[^0-9]` trong `45-21` sẽ khớp dấu `-`; trong `4521` không khớp gì — nghĩa là chuỗi toàn chữ số.',
      use: 'Lấy một trường tới dấu phân cách: `[^,]+` là "mọi thứ cho tới dấu phẩy kế tiếp" — nhanh và rõ hơn `.*?`.',
      pitfall: '"Không chứa" khác "chứa một ký tự không phải": `[^0-9]` không khớp chuỗi rỗng, và `q[^u]` không khớp `Iraq` vì sau q chẳng còn ký tự nào. Dấu `^` chỉ mang nghĩa phủ định khi đứng đầu lớp; ở chỗ khác trong lớp nó là ký tự thường.',
    },
    '1-6': {
      title: 'Ghép các mảnh lại — phép nối',
      body: 'Viết các phần tử cạnh nhau là phép nối (concatenation): chuỗi phải khớp phần thứ nhất, rồi ngay sau đó phần thứ hai, và cứ thế. Cùng với phép lặp và phép chọn, phép nối là một trong ba phép toán cơ sở định nghĩa nên ngôn ngữ chính quy.',
      syntax: 'srv-[a-c][0-9]\n└┬─┘└─┬─┘└─┬─┘\n nguyên văn · một chữ a–c · một chữ số',
      example: '`srv-[a-c][0-9]` khớp `srv-b4`. Mỗi lớp ký tự góp đúng một ký tự, nên chuỗi khớp luôn dài đúng 6.',
      use: 'Mọi mẫu định danh có cấu trúc cố định: biển số, mã phòng, mã sản phẩm.',
      pitfall: 'Khi kiểm tra dữ liệu, hãy nhớ mẫu chỉ mô tả phần nó khớp. Không neo đầu cuối thì `srv-[a-c][0-9]` vẫn "tìm thấy" trong `xsrv-a12345`. Chương III sẽ giới thiệu các neo.',
    },

    /* ===== II ===== */
    '2-1': {
      title: 'Dấu sao * — không hoặc nhiều lần',
      body: 'Lượng từ đứng sau một phần tử và cho biết phần tử đó được lặp bao nhiêu lần. Dấu sao — bao đóng Kleene, theo tên nhà toán học Stephen Kleene, người đặt nền móng cho biểu thức chính quy — cho phép lặp 0 lần hoặc nhiều lần tuỳ ý.',
      syntax: 'a*         "", a, aa, aaa, …\n-*>        >, ->, -->, …',
      example: '`-*>` khớp `>` (không gạch nào) và `--->`. `[0-9]*` khớp một dãy chữ số dài tuỳ ý, kể cả dãy rỗng.',
      use: 'Phần tuỳ chọn có thể lặp: khoảng trắng thừa ` *`, dãy số 0 đứng đầu `0*`.',
      pitfall: 'Vì chấp nhận 0 lần, `a*` khớp ở MỌI vị trí của mọi chuỗi (bằng một đoạn rỗng). Một mẫu chỉ gồm các phần tử có `*` sẽ luôn "khớp" — hầu như không bao giờ là điều bạn muốn.',
    },
    '2-2': {
      title: 'Dấu cộng + — một hoặc nhiều lần',
      body: 'Dấu cộng giống dấu sao nhưng đòi ít nhất một lần lặp. Về lý thuyết nó chỉ là cách viết gọn: `a+` tương đương `aa*`.',
      syntax: 'a+         a, aa, aaa, …  (không nhận chuỗi rỗng)\n[0-9]+     một hay nhiều chữ số',
      example: '`id=[0-9]+` khớp `id=42` nhưng không khớp `id=` — nơi mà `id=[0-9]*` lại nhận.',
      use: 'Bất cứ thứ gì "phải có nội dung": số nguyên `[0-9]+`, một từ `[a-z]+`.',
      pitfall: 'Lượng từ chỉ áp lên phần tử đứng NGAY trước nó: `ab+` nghĩa là a rồi một hay nhiều b, không phải lặp "ab". Muốn lặp cả cụm phải dùng nhóm: `(ab)+`.',
    },
    '2-3': {
      title: 'Dấu hỏi ? — có hoặc không',
      body: 'Dấu hỏi biến phần tử đứng trước thành tuỳ chọn: xuất hiện 0 hoặc 1 lần. Nó tương đương `{0,1}`.',
      syntax: 'a?         "" hoặc a\nutf-?8     utf8 hoặc utf-8',
      example: '`https?` khớp cả `http` lẫn `https`. `-?[0-9]+` khớp số nguyên có hoặc không có dấu âm.',
      use: 'Biến thể chính tả và phần tuỳ chọn: số ít/số nhiều `logs?`, dấu `+` hoặc `-` đứng đầu số.',
      pitfall: 'Dấu `?` có hai vai trò. Đứng sau một ký tự hay nhóm, nó là lượng từ "0 hoặc 1". Đứng sau MỘT LƯỢNG TỪ KHÁC (`*?`, `+?`), nó biến lượng từ đó thành lười — xem chương IV.',
    },
    '2-4': {
      title: 'Lặp đúng n lần {n}',
      body: 'Ngoặc nhọn cho phép chỉ định chính xác số lần lặp. `{n}` nghĩa là đúng n lần, không hơn không kém.',
      syntax: 'a{3}           aaa\n[0-9a-f]{6}    đúng sáu chữ số hệ 16',
      example: '`#[0-9a-f]{6}` khớp `#ff8800`. Khi kiểm tra trọn chuỗi, `#fff` (3 ký tự) và `#1a2b3c4` (7 ký tự) đều bị loại.',
      use: 'Dữ liệu có độ dài cố định: năm `[0-9]{4}`, mã bưu chính, mã màu, mã băm rút gọn.',
      pitfall: 'Khi TÌM KIẾM (không neo), `[0-9]{4}` vẫn khớp bốn chữ số đầu của `20245`. "Đúng n" chỉ là đúng n trong đoạn khớp; muốn cả chuỗi dài đúng n phải thêm neo `^…$` hoặc ranh giới `\\b`.',
    },
    '2-5': {
      title: 'Lặp trong khoảng {n,m}',
      body: 'Dạng tổng quát của lượng từ: `{n,m}` nghĩa là từ n tới m lần (tính cả hai đầu). Bỏ trống m — `{n,}` — nghĩa là từ n lần trở lên. Ba ký hiệu `*`, `+`, `?` chỉ là cách viết tắt của `{0,}`, `{1,}`, `{0,1}`.',
      syntax: 'a{2,4}     aa, aaa hoặc aaaa\na{2,}      từ hai chữ a trở lên\n[a-z0-9]{3,8}',
      example: '`[a-z0-9]{3,8}` nhận `abc` và `k8snode1` (8 ký tự), loại `ab` và `kubernetes` (10 ký tự) khi kiểm tra trọn chuỗi.',
      use: 'Ràng buộc độ dài: tên đăng nhập, mã PIN `[0-9]{4,6}`, mật khẩu `.{8,}`.',
      pitfall: 'Không được có dấu cách trong ngoặc nhọn. JavaScript coi `a{3, 8}` là chuỗi nguyên văn "a{3, 8}" chứ không báo lỗi — một lỗi rất khó thấy. Cũng không có dạng `{,m}` trong JavaScript; hãy viết `{0,m}`.',
    },
    '2-6': {
      title: 'Phối hợp các lượng từ',
      body: 'Mỗi lượng từ chỉ gắn với một phần tử, nên có thể dùng nhiều lượng từ khác nhau trong một mẫu. Đọc mẫu từ trái sang phải như một câu: "một hay nhiều chữ số, có thể có m, rồi s".',
      syntax: '[0-9]+m?s\n└──┬─┘└┬┘└ chữ s bắt buộc\n   │   └── chữ m: 0 hoặc 1 lần\n   └────── chữ số: 1 lần trở lên',
      example: '`[0-9]+m?s` khớp `30s` và `120ms`; loại `ms` (thiếu số), `5m` (thiếu s) và `1.5s` (dấu chấm không phải chữ số).',
      use: 'Phân tích giá trị kèm đơn vị trong tệp cấu hình: `30s`, `512MB`, `2h`.',
      pitfall: 'Thứ tự ưu tiên: lượng từ gắn chặt hơn phép nối, phép nối gắn chặt hơn phép chọn `|`. Vì vậy `ms?` là "m rồi s tuỳ chọn", không phải "ms tuỳ chọn" — muốn thế phải viết `(ms)?`.',
    },

    /* ===== III ===== */
    '3-1': {
      title: 'Neo đầu chuỗi ^',
      body: 'Neo là phép khẳng định có độ rộng bằng 0: nó không khớp ký tự nào mà khớp một VỊ TRÍ. Dấu `^` khớp vị trí bắt đầu chuỗi.',
      syntax: '^ERROR     "ERROR" nằm ngay đầu chuỗi',
      example: '`^ERROR` khớp `ERROR db down`, không khớp `no ERROR here` hay ` ERROR` (có dấu cách phía trước).',
      use: 'Lọc dòng theo tiền tố: dòng chú thích `^#`, dòng log bắt đầu bằng mức nghiêm trọng.',
      pitfall: 'Mặc định `^` chỉ khớp đầu CHUỖI. Muốn nó khớp đầu mỗi DÒNG trong văn bản nhiều dòng phải bật cờ `m` (multiline). Và đừng nhầm với `[^…]`: cùng ký tự nhưng trong ngoặc vuông nó mang nghĩa phủ định.',
    },
    '3-2': {
      title: 'Neo cuối chuỗi $',
      body: 'Dấu `$` khớp vị trí kết thúc chuỗi. Dùng cùng `^`, nó buộc mẫu phải khớp trọn chuỗi — đây là cách biến một mẫu "tìm kiếm" thành mẫu "kiểm tra hợp lệ".',
      syntax: 'py$        "py" nằm ở cuối chuỗi\n^abc$      cả chuỗi đúng là "abc"',
      example: '`py$` khớp `main.py`, không khớp `main.pyc` hay `setup.py.bak`.',
      use: 'Lọc theo phần mở rộng của tệp; kiểm tra dữ liệu nhập: `^[0-9]{4}$` là "đúng bốn chữ số và không gì khác".',
      pitfall: 'Quên neo là lỗi kiểm tra dữ liệu phổ biến nhất: `[0-9]{4}` "hợp lệ" với cả `abc12345xyz`. Lưu ý thêm: ở vài ngôn ngữ (Python, PCRE), `$` còn khớp ngay trước ký tự xuống dòng cuối cùng; khi cần chặt chẽ hãy dùng `\\z` hoặc `fullmatch`.',
    },
    '3-3': {
      title: 'Phép chọn |',
      body: 'Dấu gạch đứng là phép chọn (alternation): khớp biểu thức bên trái HOẶC biểu thức bên phải. Nó có độ ưu tiên thấp nhất trong mọi phép toán của regex, nên nó tách cả mẫu thành các nhánh.',
      syntax: 'GET|POST|PUT     một trong ba từ',
      example: '`GET|POST|PUT` khớp trọn `POST`, không khớp trọn `PATCH` hay `GETS`.',
      use: 'Tập giá trị rời rạc: phương thức HTTP, mức log, đuôi tệp `png|jpg|gif`.',
      pitfall: 'Bộ máy thử các nhánh từ trái sang phải và nhận nhánh ĐẦU TIÊN khớp được, không phải nhánh dài nhất. Tìm `get|getter` trong "getter" chỉ ra `get`. Hãy đặt nhánh dài hơn trước, hoặc neo mẫu lại.',
    },
    '3-4': {
      title: 'Nhóm ( ) và lượng từ',
      body: 'Ngoặc tròn gom nhiều phần tử thành một khối. Lượng từ đặt sau nhóm sẽ áp lên cả khối. Ngoặc tròn đồng thời "bắt" (capture) đoạn văn bản mà khối đó khớp để dùng về sau.',
      syntax: '(ab)+           ab, abab, ababab, …\n(/[a-z]+)+      một hay nhiều đoạn "/tên"\n(?:ab)+         nhóm nhưng không bắt',
      example: '`(/[a-z]+)+` khớp trọn `/usr/local/bin` — ba lần lặp của khối "gạch chéo + chữ" — và loại `/usr/` vì gạch chéo cuối không có chữ theo sau.',
      use: 'Cấu trúc lặp có dấu phân cách: đường dẫn, địa chỉ IP `[0-9]+(\\.[0-9]+){3}`, danh sách `a(,a)*`.',
      pitfall: 'Khi một nhóm bắt được lặp, nó chỉ giữ lại lần lặp CUỐI: với `/usr/local/bin`, nhóm 1 là `/bin`. Nếu chỉ cần gom mà không cần bắt, dùng `(?:…)` — rõ ý hơn và không làm lệch số thứ tự nhóm.',
    },
    '3-5': {
      title: 'Nhóm để giới hạn phép chọn',
      body: 'Vì `|` có độ ưu tiên thấp nhất, nó chia toàn bộ mẫu làm hai. Đặt phép chọn trong ngoặc tròn để nó chỉ áp dụng cho một phần, còn phần chung viết bên ngoài.',
      syntax: '(https?|ftp)://[a-z]+\n└────┬─────┘└───┬───┘\n  lựa chọn    phần chung',
      example: 'Bỏ ngoặc đi, `https?|ftp://[a-z]+` có nghĩa là "http(s)" HOẶC "ftp://tên" — nó nhận cả chuỗi `https` trơ trọi.',
      use: 'Tiền tố hoặc hậu tố thay đổi quanh phần thân chung: `(Mr|Ms|Dr)\\. [A-Z]`, `\\.(png|jpe?g)$`.',
      pitfall: 'Đây là mẫu URL giản lược để luyện tập. URL thật có cổng, đường dẫn, tham số, ký tự mã hoá… Trong mã nguồn thật hãy dùng bộ phân tích có sẵn (`new URL()` trong JavaScript, `urllib.parse` trong Python) thay vì tự viết regex.',
    },
    '3-6': {
      title: 'Neo kết hợp phép chọn',
      body: 'Neo cũng là một phần tử trong phép nối, nên nó chịu cùng quy tắc ưu tiên. `^A|B` được hiểu là `(^A)|(B)`: neo chỉ thuộc về nhánh đầu. Muốn neo áp lên mọi nhánh phải dùng nhóm.',
      syntax: '^(PORT|HOST)=     đầu chuỗi, một trong hai tên, dấu =\n^PORT|HOST=       SAI: "^PORT" hoặc "HOST="',
      example: '`^(PORT|HOST)=` khớp `HOST=local`; loại `MYPORT=80` (không ở đầu), `PORTS=1` (sau tên không phải dấu =) và `# HOST=x`.',
      use: 'Đọc tệp `.env` hay tệp cấu hình: lấy đúng các dòng gán của những khoá mình quan tâm.',
      pitfall: 'Lỗi kinh điển khi kiểm tra dữ liệu: `^a|b$` nhận mọi chuỗi bắt đầu bằng a HOẶC kết thúc bằng b. Luôn viết `^(a|b)$` hoặc `^(?:a|b)$`.',
    },

    /* ===== IV ===== */
    '4-1': {
      title: 'Lớp viết tắt \\d',
      body: 'Một số lớp ký tự dùng thường xuyên đến mức có ký hiệu tắt. `\\d` (digit) khớp một chữ số; dạng viết hoa `\\D` là phủ định của nó — một ký tự không phải chữ số.',
      syntax: '\\d         một chữ số, tương đương [0-9]\n\\D         tương đương [^0-9]\n\\d{4}      bốn chữ số',
      example: '`[A-Z]{3}-\\d{4}` khớp `TKT-0042`; loại `TKT-O042` vì ký tự sau dấu gạch là chữ O chứ không phải số 0.',
      use: 'Mọi nơi có số: mã ticket, số điện thoại, phiên bản `\\d+\\.\\d+\\.\\d+`.',
      pitfall: 'Trong JavaScript, `\\d` chỉ là `[0-9]`. Nhưng ở Python 3, .NET và vài bộ máy khác, `\\d` mặc định khớp cả chữ số của các hệ chữ khác (như `٣` Ả Rập, `३` Devanagari). Khi kiểm tra dữ liệu sẽ đem đi tính toán, `[0-9]` là lựa chọn không gây bất ngờ.',
    },
    '4-2': {
      title: 'Lớp \\w và \\s',
      body: '`\\w` (word) khớp một "ký tự từ": chữ cái Latinh không dấu, chữ số hoặc gạch dưới. `\\s` (space) khớp một ký tự khoảng trắng: dấu cách, tab, xuống dòng và các khoảng trắng Unicode khác. Viết hoa — `\\W`, `\\S` — là phủ định.',
      syntax: '\\w         [A-Za-z0-9_]\n\\s         dấu cách, \\t, \\n, \\r, …\n\\s*=\\s*    dấu = với khoảng trắng tuỳ ý hai bên',
      example: '`\\w+\\s*=\\s*\\w+` khớp trọn `name=app` lẫn `retries  =  3`; loại `name = my app` vì giá trị có hai từ.',
      use: 'Đọc dữ liệu do người gõ tay, nơi khoảng trắng không nhất quán: tệp cấu hình, CSV lỏng lẻo, tham số dòng lệnh.',
      pitfall: 'Trong JavaScript `\\w` KHÔNG khớp chữ có dấu: `\\w+` trên "tiếng Việt" chỉ ra `ti`. Với văn bản tiếng Việt hãy dùng thuộc tính Unicode với cờ `u`: `/[\\p{L}\\p{N}_]+/u`. Còn `\\s` thì khớp cả xuống dòng — đôi khi rộng hơn ý bạn; nếu chỉ muốn dấu cách và tab, viết `[ \\t]`.',
    },
    '4-3': {
      title: 'Thoát ký tự đặc biệt bằng \\',
      body: 'Các ký tự `. * + ? ^ $ ( ) [ ] { } | \\` mang nghĩa đặc biệt (siêu ký tự). Đặt dấu gạch chéo ngược phía trước để chúng trở lại là ký tự thường. Ngược lại, `\\` trước một số chữ cái lại TẠO RA nghĩa đặc biệt (`\\d`, `\\w`, `\\b`).',
      syntax: '\\.         một dấu chấm thật\n\\$  \\(  \\[  \\\\    ký tự $, (, [ và \\ nguyên văn',
      example: '`\\w+@\\w+\\.\\w+` loại `dev@site-io`. Nếu quên thoát, `\\w+@\\w+.\\w+` sẽ nhận nó — và nhận luôn `dev@site`, vì dấu chấm trần khớp được chữ `i`.',
      use: 'Bất cứ khi nào mẫu chứa dấu chấm của tên miền, phần mở rộng tệp, số thập phân, địa chỉ IP.',
      pitfall: 'Trong mã nguồn, regex viết trong chuỗi phải thoát HAI lần: `new RegExp("\\\\d+\\\\.")` — một lần cho chuỗi, một lần cho regex. Khi ghép dữ liệu người dùng vào regex, luôn thoát nó trước (`RegExp.escape()` hoặc `re.escape()`), nếu không sẽ bị lỗi hoặc bị tấn công chèn mẫu. Và mẫu email ở màn này chỉ để luyện tập — địa chỉ thật phức tạp hơn nhiều; cách kiểm tra đúng là gửi thư xác nhận.',
    },
    '4-4': {
      title: 'Ranh giới từ \\b',
      body: '`\\b` là một neo: nó khớp VỊ TRÍ nằm giữa một ký tự từ (`\\w`) và một ký tự không phải từ (`\\W`), hoặc giữa một ký tự từ và mép chuỗi. Như mọi neo, nó có độ rộng 0. `\\B` là phủ định: vị trí KHÔNG phải ranh giới.',
      syntax: '\\blog\\b    "log" đứng thành một từ riêng\n\\bpre      từ bắt đầu bằng "pre"',
      example: '`\\blog\\b` khớp trong `app.log saved` và `[log] ready` (dấu chấm, ngoặc là `\\W`); không khớp trong `login`, `blog`, `catalog`, `logs`.',
      use: 'Tìm kiếm "nguyên từ" (tuỳ chọn `-w` của grep), đổi tên biến mà không đụng tới biến khác chứa nó.',
      pitfall: '`\\b` định nghĩa theo `\\w`, nên trong JavaScript nó coi chữ có dấu là "không phải từ": `\\ban\\b` khớp `an` trong "bàn" vì `à` bị xem như dấu ngăn. Gạch dưới thì ngược lại, là ký tự từ: `\\blog\\b` không khớp trong `app_log`. Trong ngoặc vuông, `[\\b]` lại là ký tự backspace.',
    },
    '4-5': {
      title: 'Lượng từ tham lam và quay lui',
      body: 'Mặc định mọi lượng từ đều tham lam (greedy): chúng lấy nhiều ký tự nhất có thể. Nếu phần còn lại của mẫu vì thế không khớp được, bộ máy QUAY LUI (backtrack): nhả lại từng ký tự một cho tới khi cả mẫu khớp. Kết quả là đoạn khớp dài nhất có thể tính từ vị trí bắt đầu.',
      syntax: '.*/        mọi thứ cho tới dấu / CUỐI CÙNG',
      example: 'Với `/var/log/app.log`, `.*` trước hết nuốt cả chuỗi, rồi nhả `g`, `o`, `l`, `.`… cho tới khi gặp một dấu `/` — kết quả `/var/log/`.',
      use: 'Tách thư mục khỏi tên tệp, lấy mọi thứ tới dấu phân cách cuối cùng.',
      pitfall: 'Tham lam hay gây bất ngờ với dấu ngoặc và dấu nháy: `".*"` trên `"a" + "b"` khớp TOÀN BỘ `"a" + "b"` chứ không phải `"a"`. Cách sửa là lượng từ lười (trang sau) hoặc lớp phủ định `"[^"]*"`.',
    },
    '4-6': {
      title: 'Lượng từ lười *? +? ??',
      body: 'Thêm `?` sau một lượng từ biến nó thành lười (lazy, non-greedy): nó lấy ÍT ký tự nhất có thể, và chỉ lấy thêm khi phần còn lại của mẫu chưa khớp được.',
      syntax: '.*?        ít ký tự nhất có thể (kể cả 0)\n.+?        ít nhất có thể, tối thiểu 1\n<.*?>      từ < tới dấu > GẦN NHẤT',
      example: 'Trên `<b>bold</b>`, mẫu `<.*>` khớp cả chuỗi, còn `<.*?>` cho hai đoạn riêng `<b>` và `</b>`.',
      use: 'Lấy nội dung giữa hai dấu phân cách khi dấu đó lặp lại nhiều lần trên một dòng.',
      pitfall: 'Lười không có nghĩa là "ngắn nhất tuyệt đối": bộ máy vẫn bắt đầu ở vị trí khớp được SỚM NHẤT. `<.*?>` trên `a < b <c>` ra `< b <c>`. Lớp phủ định `<[^>]*>` thường là lựa chọn tốt hơn: nói thẳng ý định và không cần quay lui. Và regex không phân tích được HTML lồng nhau — hãy dùng bộ phân tích HTML thật.',
    },

    /* ===== V ===== */
    '5-1': {
      title: 'Nhìn trước (?=…)',
      body: 'Phép nhìn trước (lookahead) là một khẳng định có độ rộng 0: tại vị trí hiện tại, nó kiểm tra xem phần phía SAU có khớp mẫu con hay không, rồi quay về chỗ cũ mà không tiêu thụ ký tự nào. Phần được "nhìn" không nằm trong đoạn khớp.',
      syntax: 'X(?=Y)       X, với điều kiện ngay sau là Y\n\\d+(?=ms)    dãy số đứng ngay trước "ms"',
      example: 'Trên `took 120ms`, mẫu `\\d+(?=ms)` cho đoạn khớp `120` — còn `\\d+ms` cho `120ms`.',
      use: 'Trích giá trị mà bỏ đơn vị; kiểm tra nhiều điều kiện cùng lúc như mật khẩu `^(?=.*\\d)(?=.*[a-z]).{8,}$`; chèn dấu phân cách hàng nghìn: thay `\\B(?=(\\d{3})+$)` bằng dấu chấm.',
      pitfall: 'Vì không tiêu thụ ký tự, phần mẫu viết SAU phép nhìn trước sẽ bắt đầu khớp lại từ chính vị trí đó: `\\d+(?=ms)s` không bao giờ khớp. Chú ý cả lượng từ: `\\d*(?=ms)` khớp được đoạn rỗng ngay trước mọi chữ `ms`.',
    },
    '5-2': {
      title: 'Nhìn trước phủ định (?!…)',
      body: 'Phép nhìn trước phủ định thành công khi phần phía sau KHÔNG khớp mẫu con. Đây là cách diễn đạt "bất cứ thứ gì, miễn không phải X" — điều mà lớp ký tự phủ định không làm được với cả một chuỗi.',
      syntax: 'X(?!Y)          X, với điều kiện ngay sau không phải Y\n^(?!tmp-).+$    chuỗi không bắt đầu bằng "tmp-"',
      example: '`^(?!tmp-).+$` nhận `tmpfs-3` và `tls-proxy`, loại `tmp-1`. So sánh: `[^t].*` loại nhầm cả `tls-proxy`.',
      use: 'Loại trừ tiền tố hoặc từ khoá: tệp không phải tệp ẩn `^(?!\\.)`, định danh không phải từ khoá `^(?!(if|for|while)$)\\w+$`.',
      pitfall: 'Phép nhìn trước phủ định phải đi kèm neo. Không có `^`, bộ máy chỉ việc trượt sang phải một ký tự: tìm `(?!tmp-).+` trong `tmp-1` vẫn ra `mp-1`. (Ở màn này chế độ "khớp trọn chuỗi" đã neo giúp bạn.)',
    },
    '5-3': {
      title: 'Nhìn sau (?<=…)',
      body: 'Phép nhìn sau (lookbehind) kiểm tra phần văn bản đứng ngay TRƯỚC vị trí hiện tại, cũng không tiêu thụ ký tự. Dạng phủ định là `(?<!…)`. Cùng với nhìn trước, chúng được gọi chung là lookaround.',
      syntax: '(?<=Y)X       X, với điều kiện ngay trước là Y\n(?<!Y)X       X, với điều kiện ngay trước không phải Y\n(?<==)\\d+     dãy số đứng ngay sau dấu =',
      example: 'Trên `port=8080 retries=3`, mẫu `(?<==)\\d+` cho hai đoạn khớp `8080` và `3`.',
      use: 'Trích giá trị sau một nhãn: số tiền sau ký hiệu tiền tệ `(?<=\\$)\\d+`, giá trị sau `key=`.',
      pitfall: 'Hỗ trợ không đồng đều. JavaScript có lookbehind từ ES2018 (Safari từ bản 16.4) và cho phép độ dài tuỳ ý; Python `re` và PCRE đòi mẫu bên trong có độ dài CỐ ĐỊNH; Go (RE2) hoàn toàn không hỗ trợ lookaround. Khi cần chạy được ở mọi nơi, dùng nhóm bắt: `=(\\d+)` rồi lấy nhóm 1.',
    },
    '5-4': {
      title: 'Tham chiếu ngược \\1',
      body: 'Mỗi cặp ngoặc tròn bắt một đoạn văn bản và được đánh số theo thứ tự dấu mở ngoặc. `\\1` khớp lại ĐÚNG đoạn văn bản mà nhóm 1 vừa bắt — không phải khớp lại mẫu của nhóm. Về lý thuyết, tham chiếu ngược đưa regex vượt ra ngoài lớp ngôn ngữ chính quy: ôtômat hữu hạn không "nhớ" được một chuỗi dài tuỳ ý.',
      syntax: '(["\'])…\\1        dấu nháy đóng giống dấu nháy mở\n(?<q>["\'])…\\k<q>  như trên, với nhóm có tên',
      example: '`(["\']).*\\1` nhận `"it\'s"` và `\'ok\'`, loại `"ok\'`. Tương tự, `(\\w)\\1` khớp `oo` trong "book" nhưng không khớp `ok`.',
      use: 'Dấu nháy cặp đôi, thẻ đóng mở `<(\\w+)>.*</\\1>`, phát hiện từ gõ lặp `\\b(\\w+) \\1\\b`. Khi thay thế, dùng `$1` để chèn lại nội dung nhóm.',
      pitfall: '`(\\d)\\1` khớp `11`, `22` — KHÔNG khớp `12`. Muốn "hai chữ số bất kỳ" thì viết `\\d\\d`. Thêm một cặp ngoặc vào giữa mẫu sẽ làm lệch số thứ tự các nhóm phía sau; đặt tên nhóm `(?<ten>…)` giúp tránh lỗi này. Mẫu có tham chiếu ngược cũng có thể chạy rất chậm trên đầu vào dài.',
    },
    '5-5': {
      title: 'Kiểm tra ngày tháng — hình dạng, không phải ý nghĩa',
      body: 'Regex làm việc trên ký tự chứ không trên con số: nó không biết 13 lớn hơn 12. Muốn giới hạn một khoảng số, phải liệt kê các hình dạng chữ số hợp lệ bằng phép chọn. Tháng 01–12 là "0 rồi 1–9" hoặc "1 rồi 0–2".',
      syntax: '\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\n       └── tháng ───┘ └────── ngày ───────┘',
      example: 'Mẫu trên nhận `2024-02-29`, loại `2026-13-01`, `2026-00-10` và `2026-1-5` (thiếu số 0 đứng đầu).',
      use: 'Lọc sơ bộ ở tầng giao diện, tìm ngày trong log, tách ba thành phần bằng nhóm bắt để chuyển cho bộ xử lý ngày.',
      pitfall: 'Mẫu này vẫn nhận `2026-02-30` và `2025-02-29` — những ngày không tồn tại. Số ngày của tháng và năm nhuận là luật số học, không phải luật hình dạng. Quy trình đúng: dùng regex kiểm tra ĐỊNH DẠNG, rồi dùng thư viện ngày tháng kiểm tra GIÁ TRỊ.',
    },
    '5-6': {
      title: 'Đọc một dòng log — và viết regex có trách nhiệm',
      body: 'Một mẫu thực tế chỉ là phép nối của những mảnh bạn đã biết: lớp viết tắt, lượng từ, nhóm, phép chọn. Kỹ năng quan trọng là chia dữ liệu thành các trường rồi viết từng trường, cụ thể nhất có thể.',
      syntax: '\\d{4}(-\\d\\d){2} (\\d\\d:){2}\\d\\d (INFO|WARN|ERROR) .+\n└─── ngày ────┘ └─── giờ ────┘ └──── mức ─────┘ nội dung',
      example: 'Trong mã nguồn thật, đặt tên cho các nhóm để lấy dữ liệu ra: `(?<date>\\d{4}-\\d\\d-\\d\\d) (?<time>[\\d:]{8}) (?<level>[A-Z]+) (?<msg>.+)`.',
      use: 'Phân tích log, trích số liệu cho bảng theo dõi, viết quy tắc cảnh báo, lọc bằng `grep -E`.',
      pitfall: 'Coi chừng quay lui thảm hoạ: những mẫu có lượng từ lồng nhau như `(a+)+$` hay `(\\w+\\s?)*$` có thể mất thời gian tăng theo hàm mũ với đầu vào "gần khớp", làm treo cả dịch vụ (tấn công ReDoS). Cách phòng: dùng lớp cụ thể thay cho `.*`, tránh lồng lượng từ, neo mẫu, giới hạn độ dài đầu vào. Regex Lab cũng tự bảo vệ theo cách đó: biểu thức của bạn chạy trong một luồng riêng có hẹn giờ.',
    },
  };
});
