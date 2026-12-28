"""CTC và RNN-T từ đầu: thuật toán tiến kiểm bằng vét cạn, greedy so với beam, và biasing."""
import itertools, math, numpy as np
rng = np.random.default_rng(1)
lse = np.logaddexp.reduce
def log_softmax(z): return z - np.logaddexp.reduce(z, axis=-1, keepdims=True)

# ---------- CTC: blank = 0 ----------
def gop(a):                                       # luật gộp: bỏ lặp liền nhau rồi bỏ blank
    return tuple(k for k, _ in itertools.groupby(a) if k != 0)

def ctc_tien(lp, y):
    """alpha[s] = log tổng xác suất mọi đường đi đang đứng ở vị trí s của chuỗi - y1 - y2 - ..."""
    z = [0]
    for c in y: z += [c, 0]
    a = np.full(len(z), -np.inf); a[0] = lp[0, 0]
    if len(z) > 1: a[1] = lp[0, z[1]]
    for t in range(1, len(lp)):
        b = a.copy()
        for s in range(len(z)):
            ung = [a[s]] + ([a[s-1]] if s else [])
            if s > 1 and z[s] != 0 and z[s] != z[s-2]: ung.append(a[s-2])    # nhảy qua blank chỉ khi hai nhãn khác nhau
            b[s] = lse(ung) + lp[t, z[s]]
        a = b
    return lse(a[-2:]) if len(z) > 1 else a[0]

def ctc_beam(lp, rong=8, thuong=lambda tien_to, c: 0.0):
    """Prefix beam search: mỗi tiền tố giữ hai điểm, kết thúc bằng blank và bằng nhãn."""
    B = {(): (0.0, -np.inf, 0.0)}                 # tiền tố -> (blank, nhãn, điểm thưởng)
    for t in range(len(lp)):
        N = {}
        def cong(p, i, v, th):
            x = list(N.get(p, (-np.inf, -np.inf, th))); x[i] = np.logaddexp(x[i], v); N[p] = tuple(x)
        for p, (pb, pn, th) in B.items():
            cong(p, 0, np.logaddexp(pb, pn) + lp[t, 0], th)
            for c in range(1, lp.shape[1]):
                if p and c == p[-1]:
                    cong(p, 1, pn + lp[t, c], th)                            # lặp nhãn: vẫn tiền tố cũ
                    cong(p + (c,), 1, pb + lp[t, c], th + thuong(p, c))      # chỉ thành nhãn mới nếu có blank ở giữa
                else:
                    cong(p + (c,), 1, np.logaddexp(pb, pn) + lp[t, c], th + thuong(p, c))
        B = dict(sorted(N.items(), key=lambda kv: -(np.logaddexp(*kv[1][:2]) + kv[1][2]))[:rong])
    return [(p, float(np.logaddexp(a, b)), th) for p, (a, b, th) in B.items()]

# ---------- RNN-T: joint[t, u, k]; blank = đi sang khung sau, nhãn = ở lại khung và tiến u ----------
def rnnt_tien(lj, y):
    T, U = lj.shape[0], len(y); a = np.full((T, U+1), -np.inf); a[0, 0] = 0
    for t in range(T):
        for u in range(U+1):
            if t: a[t, u] = np.logaddexp(a[t, u], a[t-1, u] + lj[t-1, u, 0])
            if u: a[t, u] = np.logaddexp(a[t, u], a[t, u-1] + lj[t, u-1, y[u-1]])
    return a[T-1, U] + lj[T-1, U, 0]

def rnnt_vet_can(lj, y):                          # mọi cách xen T blank với U nhãn, blank luôn đứng cuối
    T, U, ds = lj.shape[0], len(y), []
    for vt in itertools.combinations(range(T + U - 1), U):
        t = u = 0; s = 0.0
        for i in range(T + U):
            if i in vt: s += lj[t, u, y[u]]; u += 1
            else: s += lj[t, u, 0]; t += 1
        ds.append(s)
    return lse(ds), len(ds)

if __name__ == "__main__":
    T, V = 7, 4; lp = log_softmax(rng.normal(size=(T, V)) * 1.5); y = (1, 1, 3)
    vet = lse([sum(lp[t, c] for t, c in enumerate(a)) for a in itertools.product(range(V), repeat=T) if gop(a) == y])
    n = sum(gop(a) == y for a in itertools.product(range(V), repeat=T))
    print(f"CTC  log P(y|x): tiến {ctc_tien(lp, y):.6f} | vét cạn {vet:.6f} ({n} đường đi trên {V**T})")
    lj = log_softmax(rng.normal(size=(6, 4, V))); v, m = rnnt_vet_can(lj, y)
    print(f"RNNT log P(y|x): tiến {rnnt_tien(lj, y):.6f} | vét cạn {v:.6f} ({m} đường đi)")

    print("\nGreedy chọn đường đi tốt nhất, không phải chuỗi tốt nhất:")
    p = np.log(np.array([[.4, .35, .25], [.4, .35, .25]])); g = gop(p.argmax(1))
    print("  greedy:", g, f"P={math.exp(ctc_tien(p, g)):.4f}")
    for c, s, _ in ctc_beam(p)[:2]: print("  beam:  ", c, f"P={math.exp(s):.4f}")

    print("\nBiasing: 'cardio' bị nghe thành 'cargo' vì âm cuối mờ")
    A = "-abcdefghijklmnopqrstuvwxyz"; ix = {c: i for i, c in enumerate(A)}
    def khung(d):                                 # phân phối của một khung: vài ứng viên, phần còn lại rải đều
        v = np.full(len(A), (1 - sum(d.values())) / (len(A) - len(d)))
        for c, q in d.items(): v[ix[c]] = q
        return v
    F = [{"c": .9}, {"-": .9}, {"a": .9}, {"-": .9}, {"r": .9}, {"-": .8}, {"g": .60, "d": .35}, {"-": .75, "i": .22}, {"o": .9}, {"-": .95}]
    lp = np.log(np.array([khung(d) for d in F]))
    def thuong_cum(cum, w):
        tien = {tuple(ix[c] for c in cum[:i]) for i in range(1, len(cum) + 1)}
        return lambda p, c: w if p + (c,) in tien else (-w * len(p) if p in tien and len(p) < len(cum) else 0.0)   # rời cụm giữa chừng: trả lại điểm
    for w in (0, 0.5, 1.0, 1.5):
        b = ctc_beam(lp, 16, thuong_cum("cardio", w)); print(f"  thưởng {w}: ", ["".join(A[i] for i in p) for p, _, _ in b[:3]])
