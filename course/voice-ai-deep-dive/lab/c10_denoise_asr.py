"""Khử ồn trước ASR giúp hay hại? 40 câu LibriSpeech, 2 loại nhiễu, 3 mức SNR, 4 cách xử lý, 2 ASR."""
import glob, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import soundfile as sf

ROOT, MODELS = sys.argv[1], sys.argv[2]
SR = 16000

def load():
    refs, items = {}, []
    for t in sorted(glob.glob(f"{ROOT}/*/*/*.trans.txt")):
        for line in open(t):
            k, txt = line.strip().split(" ", 1)
            refs[f"{os.path.dirname(t)}/{k}.flac"] = txt.lower()
    for spk in sorted(os.listdir(ROOT)):
        n = 0
        for f in sorted(glob.glob(f"{ROOT}/{spk}/*/*.flac")):
            x = sf.read(f, dtype="float32")[0]
            if f in refs and 4 * SR < len(x) < 14 * SR and n < 5:
                items.append((spk, x, refs[f])); n += 1
    return items[:40]

def norm(s):
    return "".join(c if c.isalnum() or c == " " else ("" if c == "'" else " ") for c in s.lower()).split()

def edits(r, h):                                     # khoảng cách Levenshtein theo từ
    d = np.arange(len(h) + 1)
    for i, a in enumerate(r, 1):
        p, d = d, np.empty_like(d); d[0] = i
        for j, b in enumerate(h, 1):
            d[j] = min(p[j] + 1, d[j - 1] + 1, p[j - 1] + (a != b))
    return int(d[-1])

def spectral_sub(x, n=512, hop=128, floor=0.1):      # trừ phổ: nhiễu ước từ 10% khung nhỏ nhất
    w = np.sqrt(np.hanning(n + 1)[:-1])
    pad = np.pad(x, (n, n)); k = 1 + (len(pad) - n) // hop
    F = np.fft.rfft(np.stack([pad[i * hop : i * hop + n] for i in range(k)]) * w, axis=1)
    mag = np.abs(F); noise = np.sort(mag, axis=0)[: max(1, k // 10)].mean(0) * 1.5
    G = np.maximum(1 - noise / (mag + 1e-9), floor)
    y = np.fft.irfft(F * G, axis=1) * w; out = np.zeros(len(pad)); s = np.zeros(len(pad))
    for i in range(k):
        out[i * hop : i * hop + n] += y[i]; s[i * hop : i * hop + n] += w**2
    return (out / np.maximum(s, 1e-3))[n : n + len(x)].astype(np.float32)

def job(a):
    import sherpa_onnx as so
    kind, snr = a
    items = load(); rng = np.random.default_rng(3)
    dn = lambda **k: so.OfflineSpeechDenoiser(so.OfflineSpeechDenoiserConfig(model=so.OfflineSpeechDenoiserModelConfig(num_threads=1, **k)))
    gt = dn(gtcrn=so.OfflineSpeechDenoiserGtcrnModelConfig(f"{MODELS}/gtcrn_simple.onnx"))
    dp = dn(dpdfnet=so.OfflineSpeechDenoiserDpdfNetModelConfig(f"{MODELS}/dpdfnet2.onnx"))
    front = {"không xử lý": lambda x: x, "trừ phổ": spectral_sub,
             "GTCRN": lambda x: np.asarray(gt.run(x, SR).samples, np.float32),
             "DPDFNet-2": lambda x: np.asarray(dp.run(x, SR).samples, np.float32)}
    w, m = f"{MODELS}/sherpa-onnx-whisper-tiny.en/tiny.en", f"{MODELS}/sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27"
    asr = {"whisper-tiny.en": so.OfflineRecognizer.from_whisper(f"{w}-encoder.int8.onnx", f"{w}-decoder.int8.onnx", f"{w}-tokens.txt"),
           "moonshine-tiny": so.OfflineRecognizer.from_moonshine_v2(f"{m}/encoder_model.ort", f"{m}/decoder_model_merged.ort", f"{m}/tokens.txt")}
    out = {}
    for i, (spk, x, ref) in enumerate(items):
        if kind == "sạch":
            y = x
        else:
            if kind == "trắng":
                n = rng.standard_normal(len(x)).astype(np.float32)
            else:                                    # tiếng rì rào: 6 giọng khác chồng lên nhau
                pick = [o for o in items if o[0] != spk]
                n = sum(np.resize(pick[j][1], len(x)) for j in rng.choice(len(pick), 6, replace=False))
            y = x + n * np.sqrt(np.mean(x**2) / np.mean(n**2) / 10 ** (snr / 10))
        for fn, f in front.items():
            z = f(y.astype(np.float32))
            for an, r in asr.items():
                s = r.create_stream(); s.accept_waveform(SR, z); r.decode_stream(s)
                rw = norm(ref); out.setdefault((an, fn), []).append((edits(rw, norm(s.result.text)), len(rw)))
    return a, out

if __name__ == "__main__":
    conds = [("sạch", 99)] + [(k, s) for k in ("trắng", "rì rào") for s in (10, 5, 0)]
    with ProcessPoolExecutor(4) as ex:
        res = dict(ex.map(job, conds))
    rng = np.random.default_rng(0); fronts = ["không xử lý", "trừ phổ", "GTCRN", "DPDFNet-2"]
    for an in ("whisper-tiny.en", "moonshine-tiny"):
        print(f"\n{an}: WER %  (trong ngoặc: khoảng 95% của chênh lệch so với không xử lý)")
        print(f"{'nhiễu':8}{'SNR':>4}  " + "".join(f"{f:>22}" for f in fronts))
        for c in conds:
            base = np.array(res[c][an, fronts[0]], float); row = ""
            for f in fronts:
                a = np.array(res[c][an, f], float); wer = 100 * a[:, 0].sum() / a[:, 1].sum()
                if f == fronts[0]: row += f"{wer:22.1f}"; continue
                idx = rng.integers(0, len(a), (4000, len(a)))
                d = 100 * (a[idx, 0].sum(1) - base[idx, 0].sum(1)) / a[idx, 1].sum(1)
                lo, hi = np.percentile(d, [2.5, 97.5]); row += f"{wer:8.1f} ({lo:+5.1f};{hi:+5.1f})"
            print(f"{c[0]:8}{'' if c[1]==99 else c[1]:>4}  {row}")
