"""Tự viết STFT, mel, F0 (YIN) và formant (LPC), rồi xem mỗi biểu diễn giữ gì và mất gì."""
import subprocess, tempfile, os
import numpy as np, soundfile as sf, librosa
from scipy.linalg import solve_toeplitz

SR, N_FFT, HOP, N_MEL = 16000, 400, 160, 80      # đúng tham số của Whisper: cửa sổ 25 ms, bước 10 ms

def noi(text, voice):                             # TTS có sẵn của macOS
    f = tempfile.mktemp(suffix=".wav")
    subprocess.run(["say", "-v", voice, "-r", "120", "-o", f, "--data-format=LEI16@16000", text], check=True)
    x, _ = sf.read(f, dtype="float32"); os.remove(f)
    return x

def stft_power(x):
    x = np.pad(x, N_FFT // 2, mode="reflect")
    w = np.hanning(N_FFT + 1)[:-1]                # Hann tuần hoàn
    n = 1 + (len(x) - N_FFT) // HOP
    khung = np.stack([x[i*HOP:i*HOP+N_FFT] * w for i in range(n)])
    return np.abs(np.fft.rfft(khung, axis=1)) ** 2          # (khung, 201 bin), mỗi bin 40 Hz

def hz2mel(f):                                    # thang Slaney: thẳng dưới 1 kHz, log ở trên
    f = np.asarray(f, float)
    return np.where(f < 1000, f / (200/3), 15 + np.log(np.maximum(f, 1e-9) / 1000) / (np.log(6.4) / 27))
def mel2hz(m):
    return np.where(m < 15, m * (200/3), 1000 * np.exp((m - 15) * np.log(6.4) / 27))

def mel_bank():
    bien = mel2hz(np.linspace(hz2mel(0), hz2mel(SR/2), N_MEL + 2))
    f = np.fft.rfftfreq(N_FFT, 1/SR)
    len_ = (f[None] - bien[:-2, None]) / np.diff(bien)[:-1, None]
    xuong = (bien[2:, None] - f[None]) / np.diff(bien)[1:, None]
    tam_giac = np.maximum(0, np.minimum(len_, xuong))
    return tam_giac * (2 / (bien[2:] - bien[:-2]))[:, None], bien

def f0_yin(x, lo=70, hi=400, win=480, nguong=0.3):
    """YIN rút gọn: hàm hiệu d(tau), chuẩn hoá theo trung bình luỹ kế, lấy tau nhỏ nhất dưới ngưỡng."""
    ra, tmax = [], SR // lo
    for i in range(0, len(x) - win - tmax, HOP):
        a = x[i:i+win]
        if np.sqrt(np.mean(a**2)) < 0.01: ra.append(np.nan); continue
        d = np.array([np.sum((a - x[i+t:i+t+win])**2) for t in range(tmax)])
        c = np.ones(tmax); c[1:] = d[1:] * np.arange(1, tmax) / np.maximum(np.cumsum(d[1:]), 1e-12)
        ung = [t for t in range(SR//hi, tmax-1) if c[t] < nguong and c[t] <= c[t+1]]
        ra.append(SR / ung[0] if ung else np.nan)
    return np.array(ra)

def formant(x, bac=16):
    """LPC: khớp bộ lọc toàn cực 1/A(z); góc của nghiệm A(z) là tần số cộng hưởng của khoang miệng."""
    g = len(x) // 2; k = x[g-400:g+400]
    k = np.append(k[0], k[1:] - 0.97 * k[:-1]) * np.hamming(800)
    r = np.correlate(k, k, "full")[799:799+bac+1]
    a = np.concatenate([[1], -solve_toeplitz(r[:-1], r[1:])])
    ng = [z for z in np.roots(a) if z.imag > 0.01]
    ket = sorted((np.angle(z)*SR/2/np.pi, -SR/np.pi*np.log(abs(z))) for z in ng)
    return [f for f, bang in ket if f > 150 and bang < 500][:2]

def cat_im(x):
    k = np.where(np.abs(x) > 0.02)[0]; return x[k[0]:k[-1]]

if __name__ == "__main__":
    M, bien = mel_bank()
    print("lệch lớn nhất so với librosa.filters.mel:", f"{np.abs(M - librosa.filters.mel(sr=SR, n_fft=N_FFT, n_mels=N_MEL)).max():.1e}")
    rong = (bien[2:] - bien[:-2]) / 2
    for f in (150, 500, 1000, 3000, 7000):
        i = np.argmin(np.abs(bien[1:-1] - f)); print(f"  quanh {f:>4} Hz: các tâm băng cách nhau ~{rong[i]:.0f} Hz")

    print("\nBốn thanh của âm tiết 'ma' tiếng Trung (giọng tổng hợp Sandy):")
    tb = {}
    for chu, ten in zip("妈麻马骂", ("1 ngang", "2 lên", "3 thấp", "4 xuống")):
        x = cat_im(noi(chu, "Sandy (Chinese (China mainland))"))
        f = f0_yin(x); f = f[~np.isnan(f)]
        dau, giua, cuoi = (np.median(p) for p in np.array_split(f, 3))
        S = np.log10(np.maximum(stft_power(x) @ M.T, 1e-10)); tb[ten] = S.mean(0)
        print(f"  thanh {ten:8} F0 đầu/giữa/cuối = {dau:4.0f} {giua:4.0f} {cuoi:4.0f} Hz, dài {len(x)/SR*1000:.0f} ms")
    v = np.stack(list(tb.values())); 
    cos = np.corrcoef(v); print("  tương quan phổ mel trung bình giữa các thanh: thấp nhất", round(cos.min(), 3))

    print("\nFormant của ba nguyên âm tiếng Tây Ban Nha, giọng trầm (Eddy) và giọng cao (Mónica):")
    for giong in ("Eddy (Spanish (Spain))", "Mónica"):
        for a in ("a", "i", "u"):
            x = cat_im(noi(a, giong)); f = formant(x)
            print(f"  {giong[:6]:7}{a}: F0={np.nanmedian(f0_yin(x)):.0f}  cộng hưởng:", ", ".join(f"{v:.0f} Hz" for v in f))
