"""Giám khảo LLM chấm sai thì tỉ lệ đỗ bị lệch: hiệu chỉnh bằng một mẫu nhỏ do người chấm lại."""
import numpy as np

rng = np.random.default_rng(1); N, n_lab = 2000, 200
print("đỗ thật   giám khảo báo   hiệu chỉnh (khoảng 95%)")
for true, sens, spec in [(0.60, 0.95, 0.80), (0.75, 0.95, 0.80), (0.90, 0.95, 0.80), (0.60, 0.80, 0.97)]:
    y = rng.random(N) < true; j = np.where(y, rng.random(N) < sens, rng.random(N) > spec)
    lab = rng.choice(N, n_lab, replace=False); est = []
    for _ in range(4000):
        b = rng.choice(lab, n_lab); a = rng.integers(0, N, N)
        se = j[b][y[b]].mean(); sp = 1 - j[b][~y[b]].mean(); est.append((j[a].mean() + sp - 1) / max(se + sp - 1, 1e-6))
    se, sp = j[lab][y[lab]].mean(), 1 - j[lab][~y[lab]].mean(); fix = (j.mean() + sp - 1) / (se + sp - 1); lo, hi = np.percentile(est, [2.5, 97.5])
    print(f"{y.mean():.3f} {j.mean():14.3f} {fix:14.3f}  [{max(lo,0):.3f}; {min(hi,1):.3f}]   (độ nhạy {sens}, độ đặc hiệu {spec})")
