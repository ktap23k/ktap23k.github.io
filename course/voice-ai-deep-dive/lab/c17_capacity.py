"""Đo thật: một luồng CPU gánh được bao nhiêu phiên ASR? Tăng số process cho tới khi máy hết nhanh lên."""
import glob, sys, time
from multiprocessing import Barrier, Process, Queue
import numpy as np
import soundfile as sf

ROOT, MODELS = sys.argv[1], sys.argv[2]; SR = 16000

def worker(bar, q, files):
    import sherpa_onnx as so
    m = f"{MODELS}/sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27"
    r = so.OfflineRecognizer.from_moonshine_v2(f"{m}/encoder_model.ort", f"{m}/decoder_model_merged.ort", f"{m}/tokens.txt", num_threads=1)
    xs = [sf.read(f, dtype="float32")[0] for f in files]
    def go(x): s = r.create_stream(); s.accept_waveform(SR, x); r.decode_stream(s)
    go(xs[0]); bar.wait(); lat = []; t0 = time.perf_counter()
    for x in xs: t = time.perf_counter(); go(x); lat.append(time.perf_counter() - t)
    q.put((time.perf_counter() - t0, sum(map(len, xs)) / SR, lat))

if __name__ == "__main__":
    files = [f for f in sorted(glob.glob(f"{ROOT}/*/*/*.flac")) if 3 < sf.info(f).duration < 8][:60]
    print("process   giây âm thanh/giây   so với 1 process   một câu: p50   p95 (ms)")
    base = None
    for n in (1, 2, 4, 6, 8):
        bar, q = Barrier(n), Queue(); ps = [Process(target=worker, args=(bar, q, files)) for _ in range(n)]
        [p.start() for p in ps]; out = [q.get() for _ in ps]; [p.join() for p in ps]
        thr = sum(a for _, a, _ in out) / max(w for w, _, _ in out); base = base or thr; L = 1000 * np.concatenate([l for *_, l in out])
        print(f"{n:7} {thr:18.0f} {thr/base:16.1f}x {np.percentile(L,50):15.0f} {np.percentile(L,95):7.0f}")
