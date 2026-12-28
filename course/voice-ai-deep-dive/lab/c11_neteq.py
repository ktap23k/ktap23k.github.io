"""Jitter buffer kiểu NetEQ rút gọn: histogram độ trễ tương đối, quên dần, lấy phân vị 95%."""
import numpy as np

rng = np.random.default_rng(5)
N = 50 * 300                                          # 5 phút, gói 20 ms
send = np.arange(N) * 20.0

def network():
    """Nền êm, xen các đợt nghẽn 3-8 giây: trễ phình lên theo cụm như hàng đợi thật."""
    d = 40 + rng.gamma(2, 2, N); i = 0
    while i < N:
        i += int(rng.exponential(1000)); L = int(rng.integers(150, 400))
        if i + L < N: d[i : i + L] += np.abs(60 * np.sin(np.linspace(0, 6 * np.pi, L))) + rng.gamma(2, 8, L)
        i += L
    return np.maximum.accumulate(send + d) - send     # không cho gói vượt nhau

d = network()

def relative(d, win=100):                             # trễ so với gói nhanh nhất 2 giây gần đây
    return np.array([d[i] - d[max(0, i - win) : i + 1].min() for i in range(N)])

def neteq(rel, q=0.95, forget=0.983, bin_ms=20):      # hai hằng số lấy từ delay_manager.h
    h = np.zeros(100); h[0] = 1; tgt = np.zeros(N)
    for i, r in enumerate(rel):
        tgt[i] = (np.searchsorted(np.cumsum(h), q) + 1) * bin_ms
        h *= forget; h[min(int(r // bin_ms), 99)] += 1 - forget
    return tgt

def play(target):
    """Độ trễ phát bám mục tiêu; nhanh/chậm tối đa 10%: mỗi khung 20 ms dịch được 2 ms."""
    delay, late, hist = 40.0 + target[0], 0, []
    base = np.array([d[max(0, i - 100) : i + 1].min() for i in range(N)])
    for i in range(N):
        want = base[i] + target[i]
        delay += np.clip(want - delay, -2, 2)
        if d[i] > delay:                              # chưa tới kịp: phải che, đồng hồ phát lùi theo
            late += 1; delay = min(d[i], delay + 20)
        hist.append(delay - base[i])
    return 100 * late / N, np.mean(hist), np.percentile(hist, 95)

rel = relative(d)
print("chiến lược             khung phải che (%)   trễ đệm TB (ms)   p95 (ms)")
for name, t in [(f"cố định {b} ms", np.full(N, float(b))) for b in (20, 40, 60, 100)] + \
               [("thích ứng, phân vị 95%", neteq(rel)), ("thích ứng, phân vị 99%", neteq(rel, q=0.99)),
                ("thích ứng, quên chậm", neteq(rel, forget=0.998))]:
    a, b, c = play(t); print(f"{name:24}{a:12.2f} {b:17.1f} {c:12.1f}")
