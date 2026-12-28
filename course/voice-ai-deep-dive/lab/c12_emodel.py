"""E-model rút gọn (ITU-T G.107 06/2015): từ trễ một chiều và mất gói ra R và MOS ước tính."""
import math

def idd(ta, sT=1.0, mT=100.0):                           # công thức 7-27, 7-28
    if ta <= mT: return 0.0
    x = math.log10(ta / mT) / math.log10(2)
    f = lambda v: (1 + v ** (6 * sT)) ** (1 / (6 * sT))
    return 25 * (f(x) - 3 * f(x / 3) + 2)

def ie_eff(ie, bpl, ppl, burst=1.0):                     # công thức 7-29
    return ie + (95 - ie) * ppl / (ppl / burst + bpl)

def mos(r):                                              # công thức B-4
    return 1.0 if r <= 0 else 4.5 if r >= 100 else 1 + 0.035 * r + r * (r - 60) * (100 - r) * 7e-6

R0 = 93.2                                                # R khi mọi tham số để mặc định, không trễ, không mất gói
print("trễ một chiều:      " + "".join(f"{t:>8} ms" for t in (50, 150, 250, 400, 600)))
for ppl in (0, 1, 3, 5):
    row = [mos(R0 - idd(t) - ie_eff(0, 10, ppl)) for t in (50, 150, 250, 400, 600)]
    print(f"mất gói {ppl}% (Bpl=10)  " + "".join(f"{m:11.2f}" for m in row))
print("Idd:                " + "".join(f"{idd(t):11.1f}" for t in (50, 150, 250, 400, 600)))
print("mất 3%, trễ 50 ms, thay đổi sức chịu mất gói của codec:",
      ", ".join(f"Bpl={b}: MOS {mos(R0 - ie_eff(0, b, 3)):.2f}" for b in (4, 10, 25)))
