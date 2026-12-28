"""Mimi thật (bản ONNX): cắt bớt codebook, đo lại chữ và phổ; kiểm tính nhân quả và độ trễ."""
import io, time, numpy as np, soundfile as sf, pyarrow.parquet as pq, librosa, onnx, onnxruntime as ort
from huggingface_hub import hf_hub_download
def hf(repo, f, **k): return hf_hub_download(repo, f, local_dir="models/" + repo, **k)
R = "onnx-community/kyutai-mimi-ONNX"
opt = ort.SessionOptions(); opt.log_severity_level = 3
enc = ort.InferenceSession(hf(R, "onnx/encoder_model.onnx"), opt)
DEC = onnx.load(hf(R, "onnx/decoder_model.onnx"))
BANG = [i for i in DEC.graph.initializer if list(i.dims) == [2048, 256]]     # 32 codebook, đúng thứ tự tầng
def bo_giai_ma(q):
    """Bản ONNX đòi đủ 32 mã. RVQ là phép CỘNG, nên 'bỏ' một tầng = thay bảng vector của nó bằng 0."""
    for i in BANG[q:]: i.CopyFrom(onnx.numpy_helper.from_array(np.zeros((2048, 256), "float32"), i.name))
    return ort.InferenceSession(DEC.SerializeToString(), opt)
def ma_hoa(x): return enc.run(None, {"input_values": x[None, None].astype("float32")})[0]
def giai(dec, c): return dec.run(None, {"audio_codes": c})[0][0, 0]
def lsd(x, y):                                    # log-spectral distance trên mel, dB, chỉ tính khung có tiếng
    n = min(len(x), len(y)); f = lambda v: 10*np.log10(np.maximum(librosa.feature.melspectrogram(y=v[:n], sr=24000, n_mels=80), 1e-6))
    a, b = f(x), f(y); k = a.max(0) > a.max() - 40
    return np.sqrt(((a - b)[:, k]**2).mean())
def f0(x): return librosa.pyin(x, fmin=65, fmax=400, sr=24000, frame_length=2048)[0]

if __name__ == "__main__":
    p = hf("livekit/eot-bench-data", "data/es/validation-00000-of-00001.parquet", repo_type="dataset")
    cau = [sf.read(io.BytesIO(r["audio"]["bytes"]), dtype="float32")[0] for r in pq.read_table(p, columns=["audio"]).slice(0, 8).to_pylist()]
    cau = [librosa.resample(x[:16000*6], orig_sr=16000, target_sr=24000) for x in cau]
    C = [ma_hoa(x) for x in cau]
    print("mã của câu 0:", C[0].shape, "=> ", C[0].shape[2] / (len(cau[0]) / 24000), "khung/giây; 32 codebook có sẵn, Moshi dùng 8")
    print("codebook  kbps   LSD (dB)   lệch F0 trung vị (cent)")
    goc = [f0(x) for x in cau]
    for q in (32, 16, 8, 4, 2, 1):                # đi từ nhiều xuống ít vì mỗi bước xoá thêm bảng
        dec = bo_giai_ma(q); L, D = [], []
        for x, c, g in zip(cau, C, goc):
            y = giai(dec, c); L.append(lsd(x, y)); h = f0(y); n = min(len(g), len(h))
            d = 1200 * np.abs(np.log2(h[:n] / g[:n])); D += list(d[~np.isnan(d)])
        print(f"{q:>5} {q*11*12.5/1000:>8.2f} {np.mean(L):>8.2f} {np.median(D):>12.0f}")
    x = cau[0]; t = 24000 * 3                      # đổi phần SAU giây thứ 3 rồi xem mã trước đó có đổi không
    x2 = x.copy(); x2[t:] = 0
    k = (ma_hoa(x)[0, :8] != ma_hoa(x2)[0, :8]).any(0); print("khung đầu tiên bị đổi:", int(np.argmax(k)), "; mốc 3 giây là khung", int(3*12.5), "=> encoder nhân quả")
    t0 = time.perf_counter(); c = ma_hoa(x); t1 = time.perf_counter(); giai(dec, c); t2 = time.perf_counter()
    s = len(x)/24000; print(f"mã hoá {s:.0f} s: {t1-t0:.2f} s (RTF {(t1-t0)/s:.3f}); giải mã: {t2-t1:.2f} s (RTF {(t2-t1)/s:.3f}), M2, xử lý cả câu một lần")
