"""Thuỷ vân trải phổ cỡ đồ chơi: nhúng, phát hiện có kiểm định thống kê, và xem kênh truyền nào làm mất dấu."""
import glob, sys
import numpy as np
import soundfile as sf
import soxr

SR, N, HOP = 16000, 512, 512
def key(k, n): return np.random.default_rng(k).choice([-1.0, 1.0], n)

def blocks(x): return np.fft.rfft(x[: len(x) // HOP * HOP].reshape(-1, HOP), axis=1)
BAND = slice(16, 112)                                     # 500-3500 Hz: nằm trong băng điện thoại

def embed(x, k, alpha=0.12):                             # nhân biên độ mỗi ô phổ với (1 +- alpha) theo khoá bí mật
    F = blocks(x); s = key(k, F[:, BAND].size).reshape(F[:, BAND].shape); F[:, BAND] *= 1 + alpha * s
    return np.concatenate([np.fft.irfft(F, axis=1).ravel(), x[len(x) // HOP * HOP :]]).astype(np.float32)

def score(y, k):                                         # z ~ N(0,1) nếu không có thuỷ vân: tương quan giữa log-biên độ và khoá
    F = np.log(np.abs(blocks(y)[:, BAND]) + 1e-6); F -= (np.roll(F, 1, 1) + np.roll(F, -1, 1)) / 2     # trừ hàng xóm để bớt nội dung lời nói
    s = key(k, F.size); f = F.ravel() - F.mean(); return float(f @ s / np.sqrt(f @ f))

def ulaw8k(x):
    y = np.clip(soxr.resample(x, SR, 8000), -1, 1); q = np.round(np.sign(y) * np.log1p(255 * abs(y)) / np.log(256) * 127) / 127
    return soxr.resample((np.sign(q) * (256 ** abs(q) - 1) / 255).astype(np.float32), 8000, SR)

files = sorted(glob.glob(f"{sys.argv[1]}/*/*/*.flac"))
X = [np.concatenate([sf.read(f, dtype="float32")[0] for f in files[i : i + 2]])[: 10 * SR] for i in range(0, 80, 2)]
W = [embed(x, 42) for x in X]; rng = np.random.default_rng(0)
print(f"méo do thuỷ vân: SNR {np.mean([10*np.log10(np.sum(x**2)/np.sum((x-w)**2)) for x, w in zip(X, W)]):.1f} dB;  {len(X)} đoạn, tối đa 10 giây;  ngưỡng z > 4 (báo nhầm lý thuyết 3/100.000)")
CH = {"nguyên vẹn": lambda y: y, "nhiễu trắng 20 dB": lambda y: y + rng.standard_normal(len(y)).astype(np.float32) * np.sqrt(np.mean(y**2) / 100),
      "điện thoại 8 kHz mu-law": ulaw8k, "đổi âm lượng một nửa": lambda y: 0.5 * y, "cắt bỏ 100 mẫu đầu (6 ms)": lambda y: y[100:],
      "phát nhanh hơn 1%": lambda y: soxr.resample(y, SR * 1.01, SR)}
print("kênh                         z trung bình   phát hiện   z khi không có thuỷ vân (TB, lớn nhất)")
for n, f in CH.items():
    a, b = np.array([score(f(w), 42) for w in W]), np.array([score(f(x), 42) for x in X]); print(f"{n:28}{a.mean():9.1f} {np.mean(a > 4):12.0%} {b.mean():14.1f}, {b.max():.1f}")
