"""Flow matching bằng numpy trên dữ liệu đồ chơi: (độ dốc F0, độ dài) của một câu có HAI cách đọc hợp lệ."""
import numpy as np
rng = np.random.default_rng(0)

def du_lieu(n):                                   # c=0: câu đọc trung tính hoặc nghi ngờ (hai cụm); c=1: câu hỏi (một cụm)
    c = rng.integers(0, 2, n); k = rng.random(n) < 0.5
    tam = np.where(c[:, None] == 1, [[2.5, 0.0]], np.where(k[:, None], [[-1.5, 1.0]], [[1.5, -1.0]]))
    return tam + rng.normal(0, [0.25, 0.25], (n, 2)), c

class MLP:                                        # 3 lớp, tanh, Adam; đạo hàm viết tay
    def __init__(s, vao, an, ra):
        kt = [vao, an, an, ra]; s.W = [rng.normal(0, 1/np.sqrt(a), (a, b)) for a, b in zip(kt, kt[1:])]
        s.b = [np.zeros(b) for b in kt[1:]]; s.m = [np.zeros_like(p) for p in s.W + s.b]; s.v = [np.zeros_like(p) for p in s.W + s.b]; s.t = 0
    def __call__(s, x):
        s.h = [x]
        for i, (W, b) in enumerate(zip(s.W, s.b)):
            x = x @ W + b; x = np.tanh(x) if i < 2 else x; s.h.append(x)
        return x
    def hoc(s, x, y, lr):
        e = s(x) - y; g = 2 * e / len(x); gW, gb = [0]*3, [0]*3
        for i in (2, 1, 0):
            if i < 2: g = g * (1 - s.h[i+1]**2)
            gW[i], gb[i] = s.h[i].T @ g, g.sum(0); g = g @ s.W[i].T
        s.t += 1
        for j, (p, d) in enumerate(zip(s.W + s.b, gW + gb)):
            s.m[j] = .9*s.m[j] + .1*d; s.v[j] = .999*s.v[j] + .001*d*d
            p -= lr * (s.m[j]/(1-.9**s.t)) / (np.sqrt(s.v[j]/(1-.999**s.t)) + 1e-8)
        return (e**2).mean()

def dau_vao(x, t, c):                             # c: 0, 1 hoặc -1 (bỏ điều kiện, dùng cho classifier-free guidance)
    t = np.broadcast_to(t, (len(x),)); f = np.pi * np.outer(t, [1, 2])
    return np.concatenate([x, np.sin(f), np.cos(f), (c[:, None] == [[0, 1]]).astype(float)], 1)

def sinh(net, c, nfe, cfg=0.0, sway=0.0, seed=1):
    x = np.random.default_rng(seed).normal(size=(len(c), 2)); u = np.linspace(0, 1, nfe + 1)
    u = u + sway * (np.cos(np.pi/2*u) - 1 + u)    # sway sampling của F5-TTS: s < 0 dồn bước về phía đầu
    for a, b in zip(u, u[1:]):
        v = net(dau_vao(x, a, c))
        if cfg: v = v + cfg * (v - net(dau_vao(x, a, np.full_like(c, -1))))
        x = x + (b - a) * v                       # Euler
    return x

def nang_luong(x, y):                             # energy distance: 0 khi hai phân phối trùng nhau
    d = lambda a, b: np.sqrt(((a[:, None] - b[None])**2).sum(-1)).mean()
    return 2*d(x, y) - d(x, x) - d(y, y)

if __name__ == "__main__":
    hq = MLP(8, 64, 2); fm = MLP(8, 128, 2); BUOC = 12000
    for i in range(BUOC):
        x1, c = du_lieu(512); lr = 2e-3 * (1 - i/BUOC) + 1e-5
        if i < 2000: hq.hoc(dau_vao(np.zeros_like(x1), 0.0, c), x1, lr)      # hồi quy MSE: điều kiện -> đáp án
        x0 = rng.normal(size=x1.shape); t = rng.random(len(x1)); xt = (1-t)[:, None]*x0 + t[:, None]*x1
        c = np.where(rng.random(len(c)) < .15, -1, c)                         # thỉnh thoảng giấu điều kiện
        loss = fm.hoc(dau_vao(xt, t, c), x1 - x0, lr)                         # đích là vận tốc x1 - x0
    th, c = du_lieu(4000); th = th[c == 0][:1500]; c0 = np.zeros(1500, int)
    print("hồi quy MSE cho câu có hai cách đọc:", np.round(hq(dau_vao(np.zeros((1, 2)), 0.0, np.array([0])))[0], 2), " (hai cụm thật ở [-1.5, 1] và [1.5, -1])")
    gan = lambda x: (np.minimum(*[np.linalg.norm(x - m, axis=1) for m in ([-1.5, 1], [1.5, -1])]) < .75).mean()
    print("\nNFE   energy distance   % mẫu rơi vào một cụm thật   (kèm sway -1)")
    for n in (1, 2, 4, 8, 16, 32):
        x, y = sinh(fm, c0, n), sinh(fm, c0, n, sway=-1.0)
        print(f"{n:>3} {nang_luong(x, th):>12.3f} {gan(x):>18.0%} {nang_luong(y, th):>22.3f} {gan(y):>6.0%}")
    print("  sàn nhiễu (thật so với thật):", round(nang_luong(th[:750], th[750:]), 3))
    print("\nCFG trên câu hỏi (cụm thật: tâm 2.5, độ lệch chuẩn 0.25):")
    for w in (0, 1, 2, 4):
        x = sinh(fm, np.ones(1500, int), 32, cfg=w); print(f"  w={w}: tâm {x[:,0].mean():.2f}, độ lệch chuẩn {x[:,0].std():.2f}")
