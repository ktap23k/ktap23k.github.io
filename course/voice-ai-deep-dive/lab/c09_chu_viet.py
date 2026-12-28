"""Đơn vị đếm quyết định con số: WER, CER, grapheme, chuẩn hoá, chữ phải-sang-trái."""
import re, unicodedata as ud, regex
def loi(a, b):
    d = list(range(len(b)+1))
    for i, x in enumerate(a, 1):
        c = d[:]; d[0] = i
        for j, y in enumerate(b, 1): d[j] = min(c[j]+1, d[j-1]+1, c[j-1]+(x != y))
    return d[-1] / len(a)
tu = str.split; ma = lambda s: list(s.replace(" ", "")); cum = lambda s: regex.findall(r"\X", s.replace(" ", ""))
print("1) Cùng một lỗi nhỏ, ba thước đo")
for l, a, b in (("Anh", "I will arrive at nine tomorrow", "I will arrive at five tomorrow"), ("Trung", "我明天九点到", "我明天五点到"), ("Nhật", "明日の九時に着きます", "明日の五時に着きます"),
                ("Thái", "พรุ่งนี้จะถึงเก้าโมง", "พรุ่งนี้จะถึงห้าโมง"), ("Hindi", "मैं कल नौ बजे पहुँचूँगा", "मैं कल पाँच बजे पहुँचूँगा"), ("Việt", "ngày mai tôi đến lúc chín giờ", "ngày mai tôi đến lúc năm giờ")):
    print(f"  {l:6} WER {loi(tu(a), tu(b)):4.0%}  CER(code point) {loi(ma(a), ma(b)):4.0%}  CER(grapheme) {loi(cum(a), cum(b)):4.0%}   {len(ma(a))} code point, {len(cum(a))} grapheme")
print("\n2) Trông giống hệt nhau, máy coi là khác")
for ten, a, b in (("Việt NFC/NFD", "tiếng Việt", ud.normalize("NFD", "tiếng Việt")), ("Ả Rập có/không dấu nguyên âm", "كِتَابٌ", "كتاب"), ("Ả Rập alef", "أحمد إلى", "احمد الى"),
                  ("Nhật toàn/bán chiều", "ＡＢＣ１２３", "ABC123"), ("Hàn NFC/NFD", "한국어", ud.normalize("NFD", "한국어")), ("Hindi nukta", "\u0958\u0932\u092e", "\u0915\u093c\u0932\u092e")):
    print(f"  {ten:30} bằng nhau? {a == b!s:5}  sau NFKC? {ud.normalize('NFKC', a) == ud.normalize('NFKC', b)}")
def a_rap(s):                                     # chuẩn hoá ĐỂ CHẤM ĐIỂM, không phải để hiển thị
    s = re.sub("[\u064b-\u0652\u0670\u0640]", "", ud.normalize("NFKC", s)); return s.translate(str.maketrans("أإآىة", "ااايه"))
print("  chuẩn hoá Ả Rập riêng:", a_rap("كِتَابٌ") == a_rap("كتاب"), a_rap("أحمد إلى") == a_rap("احمد الى"))
print("  bỏ mọi dấu (kiểu xoá category M) làm hỏng Hindi:", "".join(c for c in "पहुँचूँगा" if ud.category(c)[0] != "M"), "| và tiếng Việt:", "".join(c for c in ud.normalize("NFD", "bán bàn bạn") if ud.category(c)[0] != "M"))
print("\n3) Phải sang trái: thứ tự trong bộ nhớ là thứ tự nói; bidi chỉ xảy ra khi vẽ")
s = "الموعد 15 مايو في Hilton"; print("  ký tự đầu trong chuỗi:", ud.name(s[0]), "| hướng:", [ud.bidirectional(c) for c in "ا1H "])
print("  chèn vào mẫu tiếng Anh cần FSI/PDI để dấu câu không nhảy chỗ:", ascii("Caller said: \u2068" + "نعم" + "\u2069!"))
print("\n4) ITN phụ thuộc ngôn ngữ: cùng các chữ số, cách nhóm khác nhau")
def de_so(s):
    don = dict(ein=1, eins=1, zwei=2, drei=3, vier=4, fünf=5, sechs=6, sieben=7, acht=8, neun=9); chuc = dict(zwanzig=20, dreißig=30, vierzig=40, fünfzig=50)
    m = re.fullmatch(f"({'|'.join(don)})und({'|'.join(chuc)})", s); return don[m[1]] + chuc[m[2]]
def zh_so(s):
    so = {c: i for i, c in enumerate("零一二三四五六七八九")}; dv = {"十": 10, "百": 100, "千": 1000}; tong = phan = n = 0
    for c in s:
        if c in so: n = so[c]
        elif c in dv: phan += (n or 1)*dv[c]; n = 0
        elif c == "万": tong += (phan + n)*10000; phan = n = 0
    return tong + phan + n
print("  Đức 'fünfundzwanzig' ->", de_so("fünfundzwanzig"), "(đơn vị đọc trước chục)"); print("  Trung '三万五千零二十' ->", zh_so("三万五千零二十"), "(nhóm theo vạn, 10^4)")
n = 12345678; tail = str(n)[-3:]; head = str(n)[:-3]; print("  cùng số 12345678: Anh", f"{n:,}", "| Đức", f"{n:,}".replace(",", "."), "| Ấn Độ", re.sub(r"(?<=\d)(?=(\d\d)+$)", ",", head) + "," + tail)
