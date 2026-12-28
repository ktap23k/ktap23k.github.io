"""Ai nói lúc nào: ba cách phân người nói trên cùng một đoạn 27 giây ghép từ LibriSpeech, tự tính DER."""
import glob, itertools, sys, time
import numpy as np
import onnxruntime as ort
import sherpa_onnx as so
import soundfile as sf
from scipy.ndimage import binary_closing

ROOT, MODELS = sys.argv[1], sys.argv[2]
SR, FPS = 16000, 100                                     # chấm điểm theo khung 10 ms

def scene(spks, seed, overlap=0.5, sec=27):
    """Các lượt 2-5 giây, thỉnh thoảng người sau chen trước khi người trước dứt. Trả âm thanh và nhãn thật."""
    r = np.random.default_rng(seed); x = np.zeros(sec * SR, np.float32); y = np.zeros((sec * FPS, len(spks)), bool); t, last = 0.3, -1
    clips = {s: itertools.cycle(sorted(glob.glob(f"{ROOT}/{s}/*/*.flac"))[3:15]) for s in spks}
    order = list(range(len(spks)))
    while t < sec - 2:
        k = order.pop(0) if order else int(r.choice([i for i in range(len(spks)) if i != last])); last = k
        c = sf.read(next(clips[spks[k]]), dtype="float32")[0]; L = int(r.uniform(2, 5) * SR); a = int(t * SR)
        c = c[4000 : 4000 + min(L, len(x) - a)]; c = 0.08 * c / np.sqrt(np.mean(c**2)); x[a : a + len(c)] += c
        e = np.sqrt(np.convolve(c**2, np.ones(800) / 800, "same")); on = e[:: SR // FPS] > 0.008    # nhãn: chỗ có tiếng...
        on = binary_closing(np.pad(on, 40), np.ones(31))[40:-40]         # ...và lấp khoảng nghỉ ngắn hơn 0,3 giây giữa các từ
        f = int(t * FPS); y[f : f + len(on), k] |= on[: len(y) - f]
        t += len(c) / SR + (-r.uniform(0.3, 1.0) if r.random() < overlap else r.uniform(0.1, 0.6))
    return x + 1e-3 * r.standard_normal(len(x)).astype(np.float32), y

def der(ref, hyp):
    """DER = (bỏ sót + báo thừa + nhầm người) / tổng thời gian nói, với cách ghép nhãn tốt nhất; collar 0, tính cả chồng tiếng."""
    from scipy.optimize import linear_sum_assignment
    n = min(len(ref), len(hyp)); ref, hyp = ref[:n], hyp[:n]
    M = ref.T.astype(int) @ hyp.astype(int); i, j = linear_sum_assignment(-M)
    R, H = ref.sum(1), hyp.sum(1); right = sum((ref[:, a] & hyp[:, b]).astype(int) for a, b in zip(i, j))
    T = R.sum(); miss, fa = np.maximum(R - H, 0).sum(), np.maximum(H - R, 0).sum(); conf = (np.minimum(R, H) - right).sum()
    return [100 * v / T for v in (miss + fa + conf, miss, fa, conf)]

emb = so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(f"{MODELS}/3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx", num_threads=2))
def embed(x):
    s = emb.create_stream(); s.accept_waveform(SR, x); s.input_finished(); v = np.array(emb.compute(s)); return v / np.linalg.norm(v)

def online_centroid(x, thr=0.35, win=1.5, hop=0.5):
    """Tự viết: mỗi 0,5 giây lấy embedding 1,5 giây gần nhất, gán vào tâm cụm gần nhất hoặc mở người mới."""
    cents, y = [], np.zeros((len(x) * FPS // SR, 8), bool)
    for t in np.arange(win, len(x) / SR, hop):
        w = x[int((t - win) * SR) : int(t * SR)]; tail = w[-int(hop * SR):]
        if np.sqrt(np.mean(tail**2)) < 0.01: continue
        v = embed(w); s = [float(v @ c / np.linalg.norm(c)) for c in cents]
        if s and max(s) > thr or len(cents) == 8: k = int(np.argmax(s)); cents[k] += v
        else: cents.append(v.copy()); k = len(cents) - 1
        y[int((t - hop) * FPS) : int(t * FPS), k] = True
    return y

def pyannote(x):
    cfg = so.OfflineSpeakerDiarizationConfig(
        segmentation=so.OfflineSpeakerSegmentationModelConfig(so.OfflineSpeakerSegmentationPyannoteModelConfig(f"{MODELS}/sherpa-onnx-pyannote-segmentation-3-0/model.onnx")),
        embedding=so.SpeakerEmbeddingExtractorConfig(f"{MODELS}/3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx"),
        clustering=so.FastClusteringConfig(num_clusters=-1, threshold=0.6))
    segs = so.OfflineSpeakerDiarization(cfg).process(x).sort_by_start_time()
    y = np.zeros((len(x) * FPS // SR, max([s.speaker for s in segs]) + 1), bool)
    for s in segs: y[int(s.start * FPS) : int(s.end * FPS), s.speaker] = True
    return y

nemo = ort.InferenceSession(f"{MODELS}/sherpa-onnx-nemotron-3-diarization-int8-2026-12-21/nemotron-3-diarization.int8.onnx")
def nemotron(x):
    """Một cửa sổ duy nhất, không cache: tương đương cấu hình 30,4 giây của model card, chưa phải streaming."""
    p = np.concatenate([x[:1], x[1:] - 0.97 * x[:-1]]).astype(np.float32); T = len(x) // 160
    o = nemo.run(None, {"frontend/preemphasized": p[None], "chunk_mel_length": np.array(T, np.int64), "context_embeds": np.zeros((1, 0, 512), np.float32), "context_length": np.array(0, np.int64)})[0][0]
    return o > 0

tot = {}
for seed, spks in enumerate([("84", "3000"), ("5694", "5895", "7850"), ("84", "6241", "7976", "5895")]):
    x, y = scene(spks, seed); print(f"\n{len(spks)} người, {100*(y.sum(1)>1).sum()/(y.sum(1)>0).sum():.0f}% thời gian nói bị chồng tiếng")
    print("cách                              DER   bỏ sót báo thừa nhầm người  số người  RTF")
    for name, f in (("embedding + tâm cụm, từng bước", online_centroid), ("pyannote 3.0 + phân cụm, cả đoạn", pyannote), ("Nemotron 3 Diarization, 1 cửa sổ", nemotron)):
        t0 = time.perf_counter(); h = f(x); rt = (time.perf_counter() - t0) / (len(x) / SR); d = der(y, h)
        print(f"{name:33}{d[0]:5.1f} {d[1]:7.1f} {d[2]:8.1f} {d[3]:9.1f} {int((h.sum(0) > 20).sum()):8}  {rt:.3f}")
