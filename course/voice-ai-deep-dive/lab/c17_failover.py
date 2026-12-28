"""Cầu dao cho nhà cung cấp TTS: khi bên A treo, khách phải chịu bao nhiêu trước khi hệ thống đổi sang B?"""
import numpy as np

class Breaker:
    """Đóng: dùng A. Mở: bỏ qua A trong cool giây. Nửa mở: cho đúng một cuộc thử lại A."""
    def __init__(self, fails=3, cool=30): self.f, self.cool, self.n, self.until, self.probe = fails, cool, 0, -1.0, False
    def allow(self, t):
        if self.n < self.f: return True
        if t >= self.until and not self.probe: self.probe = True; return True
        return False
    def report(self, t, ok):
        self.probe = False
        if ok: self.n = 0
        else: self.n += 1; self.until = t + self.cool

def simulate(policy, timeout=1.2, seed=0):
    r = np.random.default_rng(seed); t, br, lat, wasted = 0.0, Breaker(), [], 0
    while t < 600:
        t += r.exponential(0.5); down = 120 <= t < 300; a = r.lognormal(-1.6, .4) if not down else 99.0; b = r.lognormal(-1.2, .4)
        use_a = br.allow(t) if policy == "cầu dao" else True
        if policy == "không dự phòng": d = min(a, 10.0)
        elif not use_a: d = b
        elif a <= timeout: d = a; br.report(t, True)
        else: d = timeout + b; br.report(t, False); wasted += 1
        lat.append((t, d))
    L = np.array(lat); s = L[(L[:, 0] >= 120) & (L[:, 0] < 300), 1]; return len(s), 1000 * np.percentile(s, 50), 1000 * np.percentile(s, 95), wasted

print("trong 180 giây bên A treo        số lượt   p50 (ms)   p95 (ms)   lượt phải chờ hết timeout")
for p in ("không dự phòng", "timeout rồi sang B", "cầu dao"): n, a, b, w = simulate(p); print(f"{p:30}{n:8} {a:10.0f} {b:10.0f} {w:12}")
