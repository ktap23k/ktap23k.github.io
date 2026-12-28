"""Độ ổn định của partial: transducer streaming thật (Zipformer 20M) so với Whisper giải mã lại nhiều lần."""
import re, time, zlib, numpy as np, soundfile as sf, sherpa_onnx
from huggingface_hub import hf_hub_download
from c03_whisper import phien_am
R = "csukuangfj/sherpa-onnx-streaming-zipformer-en-20M-2023-02-17"
def hf(f): return hf_hub_download(R, f, local_dir="models/" + R)
def nhan_dang(cach):
    return sherpa_onnx.OnlineRecognizer.from_transducer(tokens=hf("tokens.txt"), encoder=hf("encoder-epoch-99-avg-1.int8.onnx"),
        decoder=hf("decoder-epoch-99-avg-1.onnx"), joiner=hf("joiner-epoch-99-avg-1.int8.onnx"), num_threads=2,
        decoding_method=cach, max_active_paths=8)
tu = lambda s: re.sub(r"[^a-z' ]", "", s.lower()).split()
def sua(cac_ban):                                 # số từ đã hiện ra rồi bị đổi hoặc rút lại
    n = 0
    for a, b in zip(cac_ban, cac_ban[1:]):
        giu = 0
        while giu < min(len(a), len(b)) and a[giu] == b[giu]: giu += 1
        if giu == len(a) - 1 and len(b) > giu and b[giu].startswith(a[giu]): continue   # từ cuối đang mọc dài ra
        n += len(a) - giu
    return n
def stream(rec, x, buoc=1600):                    # đưa vào từng 100 ms
    s = rec.create_stream(); ra, dau = [], None; t0 = time.perf_counter()
    for i in range(0, len(x), buoc):
        s.accept_waveform(16000, x[i:i+buoc])
        while rec.is_ready(s): rec.decode_stream(s)
        w = tu(rec.get_result(s)); ra.append(w)
        if w and dau is None: dau = (i + buoc) / 16000
    return ra, dau, (time.perf_counter() - t0) / (len(x) / 16000)

if __name__ == "__main__":
    x, _ = sf.read(hf("test_wavs/1.wav"), dtype="float32"); x = np.concatenate([x, np.zeros(16000, "float32")])
    print(f"câu LibriSpeech dài {len(x)/16000:.1f} s")
    for c in ("greedy_search", "modified_beam_search"):
        ra, dau, rtf = stream(nhan_dang(c), x); print(f"  {c:21} từ đầu tiên hiện ở {dau:.1f} s, bị sửa {sua(ra)} từ / {len(ra[-1])}, RTF {rtf:.3f}")
    print("   cuối:", " ".join(ra[-1])[:120])
    W = [tu(phien_am(x[:int(16000*s)])[0]) for s in np.arange(1, len(x)/16000 + .01, 1.0)]
    print(f"  whisper-tiny, giải mã lại mỗi 1 s: bị sửa {sua(W)} từ / {len(W[-1])}")
    chot, LA = [], []                             # LocalAgreement-2: chỉ chốt phần hai lần liên tiếp giống nhau
    for a, b in zip(W, W[1:]):
        k = 0
        while k < min(len(a), len(b)) and a[k] == b[k]: k += 1
        if k > len(chot): chot = b[:k]
        LA.append(list(chot))
    print(f"  + LocalAgreement-2: bị sửa {sua(LA)} từ, đã chốt {len(chot)} / {len(W[-1])}")
    print("\nĐoạn không có ai nói, đưa thẳng vào Whisper:")
    r = np.random.default_rng(0); t = np.arange(16000*5)/16000
    for ten, v in {"im lặng": np.zeros(80000), "nhiễu trắng": r.normal(0, .02, 80000), "ù 50 Hz": .05*np.sin(2*np.pi*50*t),
                   "chuông 440 Hz ngắt quãng": .1*np.sin(2*np.pi*440*t)*((t % 1) < .4)}.items():
        s, p, l = phien_am(v.astype("float32")); nen = len(s.encode()) / len(zlib.compress(s.encode())) if s else 0
        print(f"  {ten:25} -> {s[:50]!r:54} p_nospeech={p:.2f} logprob={l:.2f} tỉ lệ nén={nen:.1f}")
