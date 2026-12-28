"""Hàng đợi quyết định đuôi độ trễ: Erlang C so với mô phỏng, rồi phân bố thời gian phục vụ có đuôi dài."""
import heapq, math
import numpy as np

def erlang_c(c, a):                                      # xác suất phải chờ, M/M/c, a = tải tính bằng số máy
    b = 1.0
    for k in range(1, c + 1): b = a * b / (k + a * b)     # Erlang B theo truy hồi
    return b / (1 - (a / c) * (1 - b))

def simulate(c, rho, service, n=200_000, seed=0):
    r = np.random.default_rng(seed); s = service(r, n); s /= s.mean()
    arr = np.cumsum(r.exponential(1 / (rho * c), n)); free = [0.0] * c; wait = np.empty(n)
    for i in range(n):
        t = heapq.heappop(free); start = max(t, arr[i]); wait[i] = start - arr[i]; heapq.heappush(free, start + s[i])
    return wait[n // 10 :], (wait + s)[n // 10 :]

exp = lambda r, n: r.exponential(1, n)
logn = lambda r, n: r.lognormal(0, 1.0, n)               # đuôi dài hơn: hệ số biến thiên 1,31
S = 200                                                  # thời gian phục vụ trung bình 200 ms
print("máy  tải    P(chờ) lý thuyết/mô phỏng   chờ TB lý thuyết/mô phỏng(ms)   p95 chờ: mũ / đuôi dài(ms)")
for c, rho in [(1, .7), (4, .7), (16, .7), (16, .85), (16, .95), (64, .95)]:
    pc = erlang_c(c, rho * c); w, _ = simulate(c, rho, exp); w2, _ = simulate(c, rho, logn)
    print(f"{c:3} {rho:5.0%} {pc:12.3f} / {np.mean(w > 0):.3f} {S*pc/(c*(1-rho)):19.0f} / {S*w.mean():<5.0f} {S*np.percentile(w,95):19.0f} / {S*np.percentile(w2,95):.0f}")
