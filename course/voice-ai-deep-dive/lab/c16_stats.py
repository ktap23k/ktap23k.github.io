"""Thống kê cho benchmark hội thoại: khoảng tin cậy, cụm theo kịch bản, pass@k và pass^k, so sánh ghép cặp."""
from math import comb, sqrt
import numpy as np

rng = np.random.default_rng(0)

def wilson(k, n, z=1.96):
    p = k / n; c = p + z * z / (2 * n); h = z * sqrt(p * (1 - p) / n + z * z / (4 * n * n)); d = 1 + z * z / n
    return (c - h) / d, (c + h) / d

print("1) 100 kịch bản, mỗi cái chạy một lần")
for k in (60, 54, 45): lo, hi = wilson(k, 100); print(f"   đỗ {k}/100: khoảng 95% [{lo:.2f}; {hi:.2f}]")

M, K = 80, 5                                             # 80 kịch bản, mỗi cái 5 lần chạy
p = rng.beta(0.8, 0.8, M); X = rng.random((M, K)) < p[:, None]
def boot(f, rows): v = [f(rows[rng.integers(0, len(rows), len(rows))]) for _ in range(4000)]; return np.percentile(v, [2.5, 97.5])
print("\n2) 80 kịch bản x 5 lần = 400 cuộc: coi độc lập hay theo cụm?")
print(f"   coi 400 cuộc độc lập:       {X.mean():.3f}  [{wilson(X.sum(), M*K)[0]:.3f}; {wilson(X.sum(), M*K)[1]:.3f}]")
lo, hi = boot(np.mean, X); print(f"   bốc lại theo kịch bản:      {X.mean():.3f}  [{lo:.3f}; {hi:.3f}]")

s = X.sum(1)
print("\n3) đỉnh cao và độ tin cậy, k = 5")
print(f"   pass@1 {X.mean():.2f}   pass@5 (đỗ ít nhất một) {np.mean(s > 0):.2f}   pass^5 (cắm p^k) {np.mean((s/K)**5):.2f}")
true3 = np.mean(p**3); plug = []; unb = []
for _ in range(2000):
    t = (rng.random((M, K)) < p[:, None]).sum(1); plug.append(np.mean((t / K) ** 3)); unb.append(np.mean([comb(int(v), 3) / comb(K, 3) for v in t]))
print(f"   pass^3 thật {true3:.3f}; ước lượng cắm (s/n)^3 trung bình {np.mean(plug):.3f}; ước lượng C(s,3)/C(n,3) {np.mean(unb):.3f}")

print("\n4) hai phiên bản, cùng bộ kịch bản: ghép cặp mạnh hơn hẳn")
def trial(paired, n=100, gain=0.10):
    d = rng.beta(0.6, 0.6, n); a = rng.random(n) < d; q = d + (1 - d) * gain / np.mean(1 - d)
    b = rng.random(n) < (q if paired else (lambda e: e + (1 - e) * gain / np.mean(1 - e))(rng.beta(0.6, 0.6, n)))
    diff = b.astype(int) - a.astype(int)
    if paired: m = abs(diff.sum()); nz = np.abs(diff).sum(); return nz > 0 and (m - 1) / sqrt(nz) > 1.96      # McNemar có hiệu chỉnh
    pa, pb = a.mean(), b.mean(); q0 = (pa + pb) / 2; return abs(pb - pa) / sqrt(2 * q0 * (1 - q0) / n + 1e-9) > 1.96
for n in (100, 300, 1000): print(f"   n={n:4}: xác suất phát hiện mức tăng 10 điểm: không ghép {np.mean([trial(False,n) for _ in range(1500)]):.0%}, ghép {np.mean([trial(True,n) for _ in range(1500)]):.0%}")

print("\n5) nhìn trộm A/B mỗi ngày rồi dừng khi p < 0,05 (hai bên thật ra giống nhau)")
def peek(days, per=100):
    a, b = np.cumsum(rng.binomial(per, .6, days)), np.cumsum(rng.binomial(per, .6, days)); n = per * np.arange(1, days + 1)
    q = (a + b) / (2 * n); return np.any(abs(a - b) / n / np.sqrt(2 * q * (1 - q) / n) > 1.96)
for d in (1, 7, 14, 30): print(f"   xem {d:2} lần: báo động giả {np.mean([peek(d) for _ in range(4000)]):.0%}")
