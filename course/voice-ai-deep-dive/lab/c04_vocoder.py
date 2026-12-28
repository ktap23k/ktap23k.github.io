"""Từ mel về sóng âm: mel không có pha. Griffin-Lim đoán pha; đo bằng phép thử khứ hồi và khoảng cách phổ."""
import io, re, subprocess, tempfile, os, time, numpy as np, soundfile as sf, librosa
from c03_whisper import phien_am
def noi(text, voice):
    f = tempfile.mktemp(suffix=".wav"); subprocess.run(["say", "-v", voice, "-o", f, "--data-format=LEI16@16000", text], check=True)
    x, _ = sf.read(f, dtype="float32"); os.remove(f); return x
def griffin_lim(A, vong, rng):
    pha = np.exp(2j*np.pi*rng.random(A.shape))
    for _ in range(vong):
        x = librosa.istft(A*pha, hop_length=160, n_fft=400); S = librosa.stft(x, hop_length=160, n_fft=400)[:, :A.shape[1]]
        pha = S / np.maximum(np.abs(S), 1e-8)     # giữ biên độ đã biết, chỉ mượn pha của tín hiệu nhất quán
    return librosa.istft(A*pha, hop_length=160, n_fft=400)
def loi(ref, hyp):
    a, b = [re.sub(r"[^a-z0-9 ]", "", s.lower()).split() for s in (ref, hyp)]; d = np.arange(len(b)+1)
    for i, x in enumerate(a, 1):
        c = d.copy(); d[0] = i
        for j, y in enumerate(b, 1): d[j] = min(c[j]+1, d[j-1]+1, c[j-1]+(x != y))
    return d[-1], len(a)
CAU = ["The train to the airport leaves from platform nine every twenty minutes.", "Please confirm the delivery address before we ship your order.",
       "She sells fresh bread and coffee near the old library.", "Your appointment has been moved to Thursday morning."]
if __name__ == "__main__":
    rng = np.random.default_rng(0); X = [noi(c, v) for c in CAU for v in ("Samantha", "Daniel")]; REF = [c for c in CAU for _ in range(2)]
    def bao(ten, Y, t=None):
        e = [loi(r, phien_am(y.astype("float32"))[0]) for r, y in zip(REF, Y)]; D = []
        for x, y in zip(X, Y):
            n = min(len(x), len(y)); a, b = (np.log10(np.maximum(np.abs(librosa.stft(v[:n], n_fft=400, hop_length=160)), 1e-3)) for v in (x, y)); D.append(20*np.sqrt(((a-b)**2).mean()))
        print(f"  {ten:28} WER khứ hồi {sum(i for i,_ in e)/sum(n for _,n in e):5.1%}   lệch phổ {np.mean(D):4.1f} dB" + (f"   {t:.3f} x realtime" if t else ""))
    bao("gốc", X)
    for nm in (80, 20):
        B = librosa.filters.mel(sr=16000, n_fft=400, n_mels=nm); P = np.linalg.pinv(B)
        for v in (0, 4, 32):
            t0 = time.perf_counter(); Y = []
            for x in X:
                M = B @ np.abs(librosa.stft(x, n_fft=400, hop_length=160))**2
                Y.append(griffin_lim(np.sqrt(np.maximum(P @ M, 1e-10)), v, rng))
            bao(f"mel {nm} băng, {v} vòng", Y, (time.perf_counter()-t0)/sum(len(x)/16000 for x in X))
