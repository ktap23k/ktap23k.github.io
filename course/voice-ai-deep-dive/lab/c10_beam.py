"""Mảng 4 micro: delay-and-sum so với MVDR khi có một người nói chen từ hướng khác."""
import glob, sys
import numpy as np
import soundfile as sf

SR, C, N, HOP = 16000, 343.0, 512, 128
rng = np.random.default_rng(1)
ROOT = sys.argv[1]
mics = np.arange(4) * 0.05                           # thẳng hàng, cách nhau 5 cm
win = np.sqrt(np.hanning(N + 1)[:-1]).astype(np.float32)
freq = np.fft.rfftfreq(N, 1 / SR)

def speech(spk):
    x = np.concatenate([sf.read(f, dtype="float32")[0] for f in sorted(glob.glob(f"{ROOT}/{spk}/*/*.flac"))[:3]])[: 8 * SR]
    return 0.1 * x / np.sqrt(np.mean(x**2))

def steer(deg):                                       # pha tương đối tại từng micro
    tau = mics * np.sin(np.radians(deg)) / C
    return np.exp(-2j * np.pi * freq[:, None] * tau[None, :])

def stft(x):
    n = 1 + (len(x) - N) // HOP
    return np.fft.rfft(np.stack([x[i * HOP : i * HOP + N] for i in range(n)]) * win, axis=1)

def field(x, deg):                                    # (khung, tần số, micro), không vọng phòng
    return stft(x)[:, :, None] * steer(deg)[None]

target, other = field(speech(84), 0), field(speech(3000), 50)
white = 0.003 * (rng.standard_normal(target.shape) + 1j * rng.standard_normal(target.shape)) * np.sqrt(N / 4)
noise = other + white
db = lambda s, n: 10 * np.log10(np.mean(np.abs(s) ** 2) / np.mean(np.abs(n) ** 2))
apply = lambda w, X: np.einsum("fm,tfm->tf", w.conj(), X)

def mvdr(cov, d, load=1e-3):                           # w = R^-1 d / (d^H R^-1 d)
    R = cov + load * np.trace(cov, axis1=1, axis2=2).real[:, None, None] / 4 * np.eye(4)
    Rd = np.linalg.solve(R, d[:, :, None])[:, :, 0]
    return Rd / np.einsum("fm,fm->f", d.conj(), Rd)[:, None]

cov = np.einsum("tfm,tfn->fmn", noise, noise.conj()) / len(noise)
d0 = steer(0)
print(f"một micro                      SINR {db(target[:, :, 0], noise[:, :, 0]):5.1f} dB")
for name, w in [("delay-and-sum", d0 / 4), ("MVDR, biết đúng nhiễu và hướng", mvdr(cov, d0)),
                ("MVDR, nhắm lệch 10 độ", mvdr(cov, steer(10)))]:
    print(f"{name:31}SINR {db(apply(w, target), apply(w, noise)):5.1f} dB")
mix = target + noise
leak = np.einsum("tfm,tfn->fmn", mix, mix.conj()) / len(mix)
for deg in (0, 10):
    w = mvdr(leak, steer(deg))
    print(f"R lẫn giọng đích, lệch {deg:2} độ     SINR {db(apply(w, target), apply(w, noise)):5.1f} dB")
for f in (300, 1000, 3000):
    k = np.argmin(abs(freq - f))
    print(f"{f} Hz: delay-and-sum giảm hướng 50 độ {-20*np.log10(abs(d0[k].conj() @ steer(50)[k]) / 4):.1f} dB")
