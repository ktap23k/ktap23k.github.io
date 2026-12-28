"""Ba mẹo cắt đuôi: chạy đua (hedging), sinh trước khi chốt lượt, và cái giá của từng mẹo."""
import numpy as np

rng = np.random.default_rng(4); N = 200_000
def ttft(n): return np.where(rng.random(n) < 0.04, rng.lognormal(7.4, 0.5, n), rng.lognormal(5.7, 0.35, n))   # 4% lượt bị chậm
pct = lambda x: "  ".join(f"p{q} {np.percentile(x, q):6.0f}" for q in (50, 95, 99))
stt, llm, tts = rng.lognormal(4.6, .3, N), ttft(N), rng.lognormal(5.0, .3, N)
print("cộng p95 từng khâu:", round(sum(np.percentile(x, 95) for x in (stt, llm, tts))), "ms;  p95 thật của tổng:", round(np.percentile(stt + llm + tts, 95)), "ms")
print(f"\nLLM một lần gọi            {pct(llm)} ms   thêm tải 0%")
for d in (300, 500, 800):
    out = np.minimum(llm, d + ttft(N)); print(f"gọi thêm bản hai sau {d} ms   {pct(out)} ms   thêm tải {np.mean(llm > d):.0%}")
shared = np.where(rng.random(N) < 0.04, rng.lognormal(7.4, .5, N), 0)                                          # sự cố chung cả hai nhánh
a, b = np.maximum(rng.lognormal(5.7, .35, N), shared), np.maximum(rng.lognormal(5.7, .35, N), shared)
print(f"chậm do lỗi chung, hedge 500 {pct(np.minimum(a, 500 + b))} ms   (cùng nhà cung cấp, cùng vùng)")

print("\nsinh trước: bắt đầu LLM khi khách vừa im, trong lúc bộ đổi lượt còn chờ 500 ms để chốt")
pause = rng.random(N) < 0.35                                                                                   # 35% khoảng im chỉ là ngập ngừng
print("chiến lược        trễ sau khi khách dứt lời          số lần gọi LLM mỗi lượt thật")
real = llm[~pause][:100_000]; r = pause.mean() / (1 - pause.mean())
print(f"chờ chốt rồi gọi  {pct(500 + real)} ms   1.00")
print(f"sinh trước        {pct(np.maximum(500, real))} ms   {1 + r:.2f}")
