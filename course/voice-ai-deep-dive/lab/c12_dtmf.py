"""Nghe DTMF trong băng bằng Goertzel, và vì sao cách này báo nhầm khi người ta đang nói."""
import glob, sys
import numpy as np
import soundfile as sf
import soxr

SR, N = 8000, 205                                        # 205 mẫu = 25,6 ms, cỡ khung kinh điển cho DTMF
LOW, HIGH = (697, 770, 852, 941), (1209, 1336, 1477, 1633)
KEYS = ["123A", "456B", "789C", "*0#D"]

def goertzel(x, f):                                      # năng lượng tại đúng một tần số, O(N) phép nhân
    w = 2 * np.cos(2 * np.pi * f / SR); s1 = s2 = 0.0
    for v in x: s1, s2 = v + w * s1 - s2, s1
    return s1 * s1 + s2 * s2 - w * s1 * s2

def detect(x, strict):
    e = float(x @ x) * N / 2 + 1e-9
    L, H = [goertzel(x, f) for f in LOW], [goertzel(x, f) for f in HIGH]
    i, j = int(np.argmax(L)), int(np.argmax(H))
    if x @ x / N < 1e-5: return None
    if not strict: return KEYS[i][j] if L[i] > 5 * sorted(L)[-2] and H[j] > 5 * sorted(H)[-2] else None
    twist = 10 * np.log10(L[i] / H[j])
    return KEYS[i][j] if (L[i] + H[j]) / e > 0.7 and -8 < twist < 4 else None

def scan(x, strict, need=2):                             # cần hai khung liên tiếp giống nhau
    out, prev, run, last = [], None, 0, None
    for k in range(0, len(x) - N, N):
        d = detect(x[k : k + N], strict); run = run + 1 if d and d == prev else (1 if d else 0); prev = d
        if run == need and d != last: out.append(d); last = d
        if d is None: last = None
    return "".join(out)

rng = np.random.default_rng(0); t = np.arange(800) / SR
tone = {KEYS[i][j]: 0.2 * (np.sin(2*np.pi*LOW[i]*t) + np.sin(2*np.pi*HIGH[j]*t)) for i in range(4) for j in range(4)}
number = "0912345678#"
sig = np.concatenate([np.r_[tone[c], np.zeros(560)] for c in number])
for snr in (30, 10, 3):
    noisy = sig + rng.standard_normal(len(sig)) * np.sqrt(np.mean(sig**2) / 10 ** (snr / 10))
    print(f"SNR {snr:2} dB: ngưỡng lỏng '{scan(noisy, False)}'   ngưỡng chặt '{scan(noisy, True)}'")
files = [f for s in ("84", "3000") for f in sorted(glob.glob(f"{sys.argv[1]}/{s}/*/*.flac"))[:20]]
talk = np.concatenate([soxr.resample(sf.read(f, dtype="float32")[0], 16000, SR) for f in files])
print(f"{len(talk)/SR/60:.1f} phút người nói, không ai bấm phím: ngưỡng lỏng báo nhầm {len(scan(talk, False))} lần, chặt {len(scan(talk, True))} lần")
