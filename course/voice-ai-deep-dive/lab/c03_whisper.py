"""Whisper-tiny bằng onnxruntime trần: mel, giải mã greedy, nhận diện ngôn ngữ. Chương 8 và 9 dùng lại file này."""
import numpy as np, librosa, onnxruntime as ort
from huggingface_hub import hf_hub_download
from tokenizers import Tokenizer
R = "onnx-community/whisper-tiny"
def hf(f): return hf_hub_download(R, f, local_dir="models/" + R)
_o = ort.SessionOptions(); _o.log_severity_level = 3
ENC = ort.InferenceSession(hf("onnx/encoder_model.onnx"), _o); DEC = ort.InferenceSession(hf("onnx/decoder_model_int8.onnx"), _o)
TOK = Tokenizer.from_file(hf("tokenizer.json")).compile(); BANK = librosa.filters.mel(sr=16000, n_fft=400, n_mels=80)
SOT, EOT, NOSP, PHIEN, NOTS = 50258, 50257, 50362, 50359, 50363
NGON_NGU = {TOK.id_to_token(i)[2:-2]: i for i in range(50259, 50358)}

def mel(x):
    x = np.pad(x[:480000], (0, max(0, 480000 - len(x)))).astype("float32")      # luôn đệm hoặc cắt về 30 giây
    S = np.abs(librosa.stft(x, n_fft=400, hop_length=160))[:, :-1] ** 2
    L = np.log10(np.maximum(BANK @ S, 1e-10)); L = np.maximum(L, L.max() - 8)
    return ((L + 4) / 4)[None].astype("float32")
def ma_hoa(x): return ENC.run(None, {"input_features": mel(x)})[0]
def logits(h, ids): return DEC.run(["logits"], {"input_ids": np.array([ids], "int64"), "encoder_hidden_states": h})[0][0]
def softmax(z): z = np.exp(z - z.max()); return z / z.sum()

def ngon_ngu(h, chon=None):
    z = logits(h, [SOT])[-1]; ten = chon or list(NGON_NGU); p = softmax(z[[NGON_NGU[t] for t in ten]])
    return sorted(zip(ten, p), key=lambda v: -v[1])

def phien_am(x, lang="en", toi_da=120, h=None):
    """Trả về (văn bản, p(không có tiếng nói), logprob trung bình)."""
    h = ma_hoa(x) if h is None else h; ids = [SOT, NGON_NGU[lang], PHIEN, NOTS]; lp = []
    nosp = softmax(logits(h, [SOT])[-1])[NOSP]
    while len(ids) < toi_da:
        z = logits(h, ids)[-1]; z[EOT+1:] = -np.inf                             # cấm token đặc biệt
        k = int(z.argmax()); lp.append(float(np.log(softmax(z)[k])))
        if k == EOT: break
        ids.append(k)
    return TOK.decode(ids[4:]).strip(), float(nosp), float(np.mean(lp))
