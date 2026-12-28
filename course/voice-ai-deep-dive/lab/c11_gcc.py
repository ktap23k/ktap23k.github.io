"""Điều khiển tắc nghẽn theo độ trễ, rút gọn từ ý tưởng của GCC: đo độ dốc trễ, giảm trước khi mất gói."""
import numpy as np

def run(mode, sec=60, dt=0.1):
    rng = np.random.default_rng(2)
    rate, q, log, prev, slope = 300.0, 0.0, [], 0.0, 0.0       # kb/s, kbit trong hàng đợi
    for k in range(int(sec / dt)):
        t = k * dt
        cap = 1000 if t < 20 else (250 if t < 40 else 1000)    # băng thông tụt ở giây 20-40
        q += (rate - cap) * dt; lost = max(0.0, q - 0.6 * cap); q = min(max(q, 0.0), 0.6 * cap)
        delay = 1000 * q / cap                                 # router có bộ đệm 600 ms
        loss = lost / (rate * dt)
        slope = 0.7 * slope + 0.3 * (delay + rng.normal(0, 1) - prev); prev = delay
        recv = min(rate, cap)
        if mode == "theo độ trễ":
            if slope > 6: rate = 0.85 * recv                   # beta = 0,85 như bản nháp GCC
            elif slope > -3 and delay < 30: rate *= 1.08 ** dt
        elif mode == "theo mất gói":                           # luật 2% / 10% trong bản nháp GCC
            if loss > 0.10: rate *= 1 - 0.5 * loss
            elif loss < 0.02: rate *= 1.05 ** dt
        rate = min(rate, 900); log.append((t, rate, delay, loss))
    return np.array(log)

print("điều khiển      giai đoạn      tốc độ TB(kb/s)  trễ hàng đợi TB(ms)  p95(ms)  mất gói TB")
for mode in ("cố định 300", "theo mất gói", "theo độ trễ"):
    L = run(mode)
    for a, b in ((0, 20), (20, 40), (40, 60)):
        s = L[(L[:, 0] >= a) & (L[:, 0] < b)]
        print(f"{mode:15} {a:2}-{b:2} giây {s[:,1].mean():13.0f} {s[:,2].mean():18.0f} {np.percentile(s[:,2],95):12.0f} {s[:,3].mean():10.1%}")
