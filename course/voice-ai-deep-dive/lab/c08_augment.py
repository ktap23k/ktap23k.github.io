"""Augmentation tự viết (vang, ồn, điện thoại), rồi đo WER theo điều kiện và theo giọng, có khoảng tin cậy."""
import re, subprocess, tempfile, os, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
from c03_whisper import phien_am
def noi(text, voice):
    f = tempfile.mktemp(suffix=".wav"); subprocess.run(["say", "-v", voice, "-o", f, "--data-format=LEI16@16000", text], check=True)
    x, _ = sf.read(f, dtype="float32"); os.remove(f); return x
def vang(x, rng, t60=0.6, drr_db=0.0):            # RIR nhân tạo: xung trực tiếp + đuôi nhiễu tắt dần 60 dB sau t60 giây
    n = int(t60*16000); duoi = rng.normal(size=n) * 10**(-3*np.arange(n)/n); duoi[:40] = 0
    duoi *= 10**(-drr_db/20) / np.sqrt((duoi**2).sum()); h = duoi; h[0] = 1.0
    y = fftconvolve(x, h)[:len(x)]; return y * np.sqrt((x**2).mean() / (y**2).mean())
def on(x, n, snr_db):                             # tính công suất tiếng nói trên phần CÓ tiếng, không tính khoảng lặng
    p = (x[np.abs(x) > .02]**2).mean(); return x + n[:len(x)] * np.sqrt(p / 10**(snr_db/10) / (n[:len(x)]**2).mean())
def dien_thoai(x):                                # 300-3400 Hz, 8 kHz, mu-law 8 bit
    y = resample_poly(sosfilt(butter(4, [300, 3400], "band", fs=16000, output="sos"), x), 1, 2); y = np.clip(y, -1, 1)
    m = np.round((np.sign(y)*np.log1p(255*np.abs(y))/np.log(256) + 1)*127.5)/127.5 - 1
    return resample_poly(np.sign(m)*(256**np.abs(m) - 1)/255, 2, 1)
def loi(ref, hyp):
    a, b = [re.sub(r"[^a-z ]", "", s.lower()).split() for s in (ref, hyp)]; d = np.arange(len(b)+1)
    for i, x in enumerate(a, 1):
        c = d.copy(); d[0] = i
        for j, y in enumerate(b, 1): d[j] = min(c[j]+1, d[j-1]+1, c[j-1]+(x != y))
    return d[-1], len(a)
CAU = """The nurse will call you back before the end of the day.|My order arrived with a broken handle and a missing screw.|Could you repeat the last part more slowly please.
We would like to cancel the second room but keep the first one.|The package was left with the neighbour across the street.|I forgot my password and the reset link has expired.
There is water leaking from the pipe under the kitchen sink.|Please transfer half of the balance to my savings account.|The meeting was moved because the manager is travelling.
Do you have a table for four near the window tonight.|The battery drains quickly when the screen is bright.|She asked for a receipt but the printer was out of paper.""".replace("\n", "|").split("|")
GIONG = {"Mỹ": "Samantha", "Anh": "Daniel", "Úc": "Karen", "Ấn": "Rishi", "Ireland": "Moira", "Nam Phi": "Tessa"}
def wer(E): E = np.array(E); return E[:, 0].sum() / E[:, 1].sum()
def ci(E, rng, B=4000):                           # bootstrap theo CÂU vì lỗi trong một câu không độc lập với nhau
    E = np.array(E); i = rng.integers(0, len(E), (B, len(E))); w = E[i, 0].sum(1)/E[i, 1].sum(1); return np.percentile(w, [2.5, 97.5])
if __name__ == "__main__":
    rng = np.random.default_rng(0); A = {(g, i): noi(c, v) for g, v in GIONG.items() for i, c in enumerate(CAU)}
    ba = sum(A[g, i][:48000] if len(A[g, i]) >= 48000 else np.pad(A[g, i], (0, 48000-len(A[g, i]))) for g in GIONG for i in (0, 3)); ba = np.tile(ba, 4)
    DK = {"sạch": lambda x: x, "vang T60 0,6 s": lambda x: vang(x, rng), "tiếng người 10 dB": lambda x: on(x, ba, 10), "tiếng người 0 dB": lambda x: on(x, ba, 0),
          "điện thoại": dien_thoai, "vang + 10 dB + điện thoại": lambda x: dien_thoai(on(vang(x, rng), ba, 10))}
    print(f"{'điều kiện':28} WER    KTC 95%   ({len(CAU)} câu x {len(GIONG)} giọng tổng hợp, whisper-tiny)"); giu = {}
    for ten, f in DK.items():
        E = {k: loi(CAU[k[1]], phien_am(f(x).astype("float32"))[0]) for k, x in A.items()}; giu[ten] = E; v = list(E.values()); a, b = ci(v, rng)
        print(f"{ten:28} {wer(v):5.1%}  [{a:.1%}, {b:.1%}]")
    print("\nTheo giọng, điều kiện 'vang + 10 dB + điện thoại':"); E = giu["vang + 10 dB + điện thoại"]
    for g in GIONG: v = [E[g, i] for i in range(len(CAU))]; a, b = ci(v, rng); print(f"  {g:8} {wer(v):5.1%}  [{a:.1%}, {b:.1%}]")
