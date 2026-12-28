"""Cuộc gọi 60 lượt: chép nguyên lịch sử, cửa sổ trượt, và trạng thái có cấu trúc + tóm tắt theo khối."""
SYS, TOOLS, USER, BOT, RESULT = 900, 1200, 25, 45, 350     # số token giả định cho mỗi phần

def full(n):   return SYS + TOOLS + n * (USER + BOT) + (n // 3) * RESULT
def window(n, k=8): return SYS + TOOLS + min(n, k) * (USER + BOT) + min(n // 3, k // 3) * RESULT
def blocks(n, every=12, state=220, summ=160):
    """Cứ 12 lượt gấp phần cũ vào tóm tắt một lần; giữa hai lần gấp chỉ nối thêm nên tiền tố giữ nguyên."""
    tail = n % every + (every // 2 if n >= every else 0)
    return SYS + TOOLS + (summ if n >= every else 0) + tail * (USER + BOT) + (tail // 3) * RESULT + state

def cached(kind, n):                                       # phần tiền tố không đổi so với lượt trước
    if n == 0: return 0
    if kind == "full": return full(n - 1)
    if kind == "window": return full(n - 1) if n <= 8 else SYS + TOOLS
    return SYS + TOOLS if n % 12 == 0 else blocks(n - 1) - 220           # khối trạng thái đặt CUỐI nên không phá cache

print("cách giữ ngữ cảnh       token lượt 60   tổng 60 lượt   phải tính lại   token còn cache")
for name, f, k in (("chép nguyên", full, "full"), ("cửa sổ 8 lượt", window, "window"), ("tóm tắt khối + trạng thái", blocks, "blocks")):
    tot = sum(f(n) for n in range(61)); hit = sum(min(cached(k, n), f(n)) for n in range(61))
    print(f"{name:26}{f(60):10} {tot:14} {tot-hit:15} {hit/tot:14.0%}")
