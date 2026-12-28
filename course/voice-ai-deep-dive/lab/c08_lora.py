"""LoRA từ đầu trên một lớp tuyến tính: ít dữ liệu thì hạng thấp là một cách kìm overfit, và quên ít hơn."""
import numpy as np
rng = np.random.default_rng(0); D, R_THAT = 96, 4
W0 = rng.normal(0, 1/np.sqrt(D), (D, D))                                      # "model nền"
DELTA = rng.normal(0, 1, (D, R_THAT)) @ rng.normal(0, 1, (R_THAT, D)) / D * 1.2  # miền mới lệch nền theo vài hướng
def mau(n, W): X = rng.normal(size=(n, D)); return X, X @ W + rng.normal(0, .3, (n, D))
def train(n, r, buoc=1500, lr=3e-3):
    """r = None: sửa toàn bộ W. Ngược lại W = W0 + (alpha/r) A B, với B khởi tạo bằng 0 để lúc đầu bằng đúng model nền."""
    X, Y = mau(n, W0 + DELTA)
    P = [np.zeros((D, D))] if r is None else [rng.normal(0, 1/np.sqrt(D), (D, r)), np.zeros((r, D))]
    m = [np.zeros_like(p) for p in P]; v = [np.zeros_like(p) for p in P]
    for t in range(1, buoc+1):
        H = P[0] if r is None else 2*P[0] @ P[1]                              # alpha/r = 2
        G = 2*X.T @ (X @ (W0 + H) - Y)/n
        g = [G] if r is None else [2*G @ P[1].T, 2*P[0].T @ G]
        for i in range(len(P)):
            m[i] = .9*m[i] + .1*g[i]; v[i] = .999*v[i] + .001*g[i]**2; P[i] -= lr*(m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.999**t))+1e-8)
    return P[0] if r is None else 2*P[0] @ P[1]
loi = lambda W, that: ((W - that)**2).sum()/D                                 # sai số kỳ vọng trên dữ liệu mới, đã trừ nhiễu
print(f"model nền chưa chỉnh: lỗi miền mới {loi(W0, W0+DELTA):.3f}")
print("số mẫu   cách          tham số   lỗi miền mới   lỗi miền cũ (quên)")
for n in (60, 200, 2000):
    for r in (None, 2, 4, 16):
        W = W0 + train(n, r); so = D*D if r is None else 2*D*r
        print(f"{n:>5}   {'toàn bộ' if r is None else f'LoRA r={r}':12} {so:>7} {loi(W, W0+DELTA):>12.3f} {loi(W, W0):>14.3f}")
