"""TTS/S2S sinh theo bước: mỗi bước cả batch ra 80 ms âm thanh. Bao nhiêu phiên thì bắt đầu đứt tiếng?"""
import numpy as np

FRAME = 80.0                                             # một bước sinh ra 80 ms âm thanh cho mỗi phiên trong batch
step = lambda b: 14 + 0.9 * b                            # ms cho một bước, GIẢ ĐỊNH: phần cố định + phần theo batch
print("trần lý thuyết:", int((FRAME - 14) / 0.9), "luồng phát cùng lúc nếu mọi bước đều đúng nhịp")

def run(sessions, cap=64, talk=0.45, buf=160.0, sec=300, seed=0):
    """sessions người đang gọi; bot nói khoảng talk thời gian. Mỗi lượt cần 2-6 giây âm thanh. Máy phát đệm trước buf ms."""
    r = np.random.default_rng(seed); t = 0.0; mean_say = 4000; idle = mean_say * (1 - talk) / talk
    nxt = r.exponential(idle, sessions); need = np.zeros(sessions); made = np.zeros(sessions); born = np.full(sessions, -1.0); start = np.full(sessions, -1.0)
    ttfa, stall, frames, load = [], 0, 0, []
    while t < sec * 1000:
        new = (need == 0) & (nxt <= t); need[new] = r.uniform(2000, 6000, new.sum()); made[new] = 0; born[new] = nxt[new]; start[new] = -1
        act = np.flatnonzero(need > 0)
        if len(act) == 0: t = nxt.min(); continue
        slack = np.where(start[act] < 0, -1e6 + born[act] * 1e-3, start[act] + made[act] - t)   # ai sắp hết tiếng thì phục vụ trước
        b = act[np.argsort(slack)[:cap]]; t += step(len(b)) * r.lognormal(0, 0.15); load.append(len(b))
        for i in b:
            made[i] += FRAME; frames += 1
            if start[i] < 0 and made[i] >= buf: start[i] = t; ttfa.append(t - born[i])
            elif start[i] >= 0 and t > start[i] + made[i] - FRAME: stall += 1; start[i] = t - made[i] + FRAME      # khung tới sau giờ phát
            if made[i] >= need[i]: need[i] = 0; nxt[i] = max(t, start[i] + made[i]) + r.exponential(idle)
    return np.percentile(ttfa, 50), np.percentile(ttfa, 95), 100 * stall / frames, np.mean(load)

print("phiên  trần batch   TTFA p50  p95 (ms)   khung trễ giờ phát   batch TB")
for s, cap in [(40, 64), (120, 64), (160, 64), (200, 64), (240, 64), (240, 16)]:
    a, b, c, d = run(s, cap); print(f"{s:5} {cap:8} {a:14.0f} {b:6.0f} {c:18.2f}% {d:12.1f}")
