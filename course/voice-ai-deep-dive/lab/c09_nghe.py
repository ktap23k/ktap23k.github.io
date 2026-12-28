"""Tiếng nói người thật, bốn ngôn ngữ: nhận diện ngôn ngữ theo độ dài, ép sai ngôn ngữ, WER so với CER."""
import io, re, unicodedata as ud, numpy as np, soundfile as sf, pyarrow.parquet as pq
from huggingface_hub import hf_hub_download
from c03_whisper import ma_hoa, ngon_ngu, phien_am
from c09_chu_viet import loi
def nap(l, n):
    p = hf_hub_download("livekit/eot-bench-data", f"data/{l}/validation-00000-of-00001.parquet", repo_type="dataset", local_dir="models/livekit/eot-bench-data"); ra = []
    for r in pq.read_table(p, columns=["audio", "words", "duration"]).to_pylist():
        if 5 < r["duration"] < 15 and r["words"]: ra.append((sf.read(io.BytesIO(r["audio"]["bytes"]), dtype="float32")[0], r["words"]))
        if len(ra) == n: return ra
sach = lambda s: re.sub(r"\s+", " ", "".join(c if ud.category(c)[0] in "LMN" else " " for c in ud.normalize("NFKC", s).lower())).strip()
N = 25; D = {l: nap(l, N) for l in ("es", "hi", "ja", "ko")}
print(f"\n==== NGHE ====\nNhận diện ngôn ngữ, {N} lượt mỗi thứ tiếng, whisper-tiny, 99 lựa chọn / chỉ 4 lựa chọn")
for g in (0.5, 1, 2, 4):
    d = {}
    for l, X in D.items():
        kq = [ma_hoa(x[int(w[0]["start"]*16000):][:int(g*16000)]) for x, w in X]
        d[l] = (np.mean([ngon_ngu(h)[0][0] == l for h in kq]), np.mean([ngon_ngu(h, list(D))[0][0] == l for h in kq]))
    print(f"  {g:>3} s đầu: " + "   ".join(f"{l} {a:.0%}/{b:.0%}" for l, (a, b) in d.items()))
print("\nPhiên âm khi khai đúng ngôn ngữ (tham chiếu: transcript kèm dataset)")
for l, X in D.items():
    W, C = [], []
    for x, w in X:
        ref = sach(" ".join(k["word"] for k in w)); hyp = sach(phien_am(x, l)[0]); W.append((loi(ref.split(), hyp.split()), len(ref.split()))); C.append((loi(list(ref.replace(" ", "")), list(hyp.replace(" ", ""))), len(ref.replace(" ", ""))))
    tb = lambda v: sum(a*b for a, b in v)/sum(b for _, b in v); print(f"  {l}: WER {tb(W):.0%}   CER {tb(C):.0%}")
x, w = D["es"][4]; print("\nCùng một đoạn tiếng Tây Ban Nha, khai ba ngôn ngữ khác nhau:\n  tham chiếu:", " ".join(k["word"].strip() for k in w)[:90])
for l in ("es", "en", "ja"): t, p, lp = phien_am(x, l); print(f"  khai {l}: {t[:80]!r} logprob={lp:.2f}")
