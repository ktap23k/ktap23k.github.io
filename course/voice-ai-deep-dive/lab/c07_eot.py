"""Huấn luyện bộ phát hiện hết lượt cỡ nhỏ: encoder đóng băng + một đầu tuyến tính, thử chéo ngôn ngữ."""
import io, os, numpy as np, soundfile as sf, pyarrow.parquet as pq, librosa, onnxruntime as ort
from concurrent.futures import ThreadPoolExecutor
from huggingface_hub import hf_hub_download
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import roc_auc_score
o = ort.SessionOptions(); o.log_severity_level = 3; o.intra_op_num_threads = 1
def hf(r, f, **k): return hf_hub_download(r, f, local_dir="models/" + r, **k)
ENC = ort.InferenceSession(hf("onnx-community/whisper-tiny", "onnx/encoder_model.onnx"), o)
ST = ort.InferenceSession(hf("pipecat-ai/smart-turn-v3", "smart-turn-v3.2-cpu.onnx"), o)
BANK = librosa.filters.mel(sr=16000, n_fft=400, n_mels=80); NN = ["es", "hi", "ja", "ko"]

def mel(x, chuan_hoa=False):
    if chuan_hoa: x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
    S = np.abs(librosa.stft(x, n_fft=400, hop_length=160))[:, :-1]**2
    L = np.log10(np.maximum(BANK @ S, 1e-10)); L = np.maximum(L, L.max() - 8); return ((L + 4)/4).astype("float32")
def ngon_dieu(x):                                 # đặc trưng làm tay, 1,5 giây cuối: năng lượng, F0, đoạn hữu thanh cuối
    y = x[-int(1.7*16000):-int(.2*16000)]; e = np.log10(librosa.feature.rms(y=y, frame_length=400, hop_length=160)[0] + 1e-4)
    f = librosa.yin(y, fmin=70, fmax=400, sr=16000, frame_length=1024, hop_length=160); n = min(len(e), len(f)); e, f = e[:n], np.log2(f[:n])
    k = e > e.max() - 1.2; f = f[k] if k.sum() > 8 else np.zeros(9); t = np.linspace(-1, 1, len(f)); u = np.linspace(-1, 1, 30)
    return [np.polyfit(t, f, 1)[0], f[-8:].mean() - f.mean(), f.std(), np.polyfit(u, e[-30:], 1)[0], e[-15:].mean() - e.max(), k.mean()]
def mot(q):
    x, moc = q; x = x[:int(moc*16000)][-128000:]  # NHÂN QUẢ: chỉ âm thanh tới mốc quyết định, tối đa 8 giây
    x = np.pad(x, (128000 - len(x), 0)); M = mel(np.pad(x, (0, 480000 - 128000)))
    h = ENC.run(None, {"input_features": M[None]})[0][0, 340:400]            # 1,2 giây cuối, 20 ms mỗi khung
    s = ST.run(None, {"input_features": mel(x, True)[None]})[0][0, 0]
    return np.concatenate([h.mean(0), h[-20:].mean(0)]), ngon_dieu(x), s
def nap(l):
    p = hf("livekit/eot-bench-data", f"data/{l}/validation-00000-of-00001.parquet", repo_type="dataset"); Q, y, g = [], [], []
    rng = np.random.default_rng(0)
    for i, r in enumerate(pq.read_table(p, columns=["audio", "silence_spans"]).slice(0, 220).to_pylist()):
        x = sf.read(io.BytesIO(r["audio"]["bytes"]), dtype="float32")[0]; sp = [s for s in r["silence_spans"] if s["end"] - s["start"] >= .2]
        hold = [s for s in sp if s["label"] == "hold"]; chon = [s for s in sp if s["label"] == "eot"] + ([hold[rng.integers(len(hold))]] if hold else [])
        for s in chon: Q.append((x, s["start"] + .2)); y.append(s["label"] == "eot"); g.append(i)
    with ThreadPoolExecutor(4) as ex: R = list(ex.map(mot, Q))
    return [np.array(v) for v in zip(*R)] + [np.array(y, int), np.array(g)]

if __name__ == "__main__":
    f = "models/eot_dac_trung.npz"
    if not os.path.exists(f): np.savez(f, **{f"{l}{i}": v for l in NN for i, v in enumerate(nap(l))})
    Z = np.load(f); D = {l: [Z[f"{l}{i}"] for i in range(5)] for l in NN}
    for l in NN: print(l, "hết lượt:", D[l][3].sum(), " ngập ngừng:", (1-D[l][3]).sum())
    hoc = lambda l: D[l][4] % 2 == 0; thu = lambda l: D[l][4] % 2 == 1        # chia theo LƯỢT, không theo mẫu
    def fit(X, y): return make_pipeline(StandardScaler(), LogisticRegression(C=3e-4 if X.shape[1] > 100 else 1.0, max_iter=2000)).fit(X, y)
    def auc(m, l, k): return roc_auc_score(D[l][3][thu(l)], m.predict_proba(D[l][k][thu(l)])[:, 1])
    print("\nAUC, đầu tuyến tính trên encoder Whisper-tiny đóng băng (hàng: học, cột: thử)\n      " + "     ".join(NN))
    Mx = np.array([[auc(fit(D[a][0][hoc(a)], D[a][3][hoc(a)]), b, 0) for b in NN] for a in NN])
    for a, r in zip(NN, Mx): print(f"  {a}  " + "  ".join(f"{v:.3f}" for v in r))
    cheo = Mx[~np.eye(4, dtype=bool)].mean(); print(f"  cùng ngôn ngữ {np.diag(Mx).mean():.3f}, khác ngôn ngữ {cheo:.3f}")
    print("\nmô hình                                   " + "     ".join(NN))
    def gop(k): return fit(np.concatenate([D[l][k][hoc(l)] for l in NN]), np.concatenate([D[l][3][hoc(l)] for l in NN]))
    A, B = gop(0), gop(1)
    def dong(ten, v): print(f"  {ten:36}" + "  ".join(f"{q:.3f}" for q in v))
    dong("6 đặc trưng ngôn điệu, học gộp", [auc(B, l, 1) for l in NN]); dong("encoder đóng băng, học gộp", [auc(A, l, 0) for l in NN])
    dong("Smart Turn v3.2, dùng nguyên", [roc_auc_score(D[l][3][thu(l)], D[l][2][thu(l)]) for l in NN])
    print("\nNgưỡng lấy ở 'es' sao cho cắt lời nhầm 10%, bê nguyên sang ngôn ngữ khác (model học gộp):")
    p = {l: (A.predict_proba(D[l][0][thu(l)])[:, 1], D[l][3][thu(l)]) for l in NN}; ng = np.quantile(p["es"][0][p["es"][1] == 0], .9)
    for l in NN: s, y = p[l]; print(f"  {l}: cắt nhầm {np.mean(s[y==0] > ng):.0%}, bắt được ngay ở 200 ms {np.mean(s[y==1] > ng):.0%}")
