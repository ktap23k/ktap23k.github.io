"""Khung thời gian của model full-duplex: dựng inner monologue từ mốc từ thật, rồi mô phỏng ba cách gọi tool."""
import numpy as np, pyarrow.parquet as pq
from huggingface_hub import hf_hub_download
KHUNG = 0.08
def doc_thoai_noi_tam(words):
    """Mỗi khung đúng một token text. PAD: chưa có chữ; EPAD: báo 'từ kế tiếp bắt đầu ngay sau đây'.
    Ở đây coi mỗi từ là một token; bản thật dùng SentencePiece nên một từ có thể chiếm vài khung."""
    T = int(np.ceil(words[-1]["end"] / KHUNG)) + 1; W = ["PAD"] * T; tre = 0
    for w in words:
        i = int(w["start"] / KHUNG)
        while i < T and W[i] not in ("PAD", "EPAD"): i += 1; tre += 1        # khung đã có chữ: đẩy sang khung sau
        if i < T: W[i] = w["word"]
        if 0 < i < T and W[i-1] == "PAD": W[i-1] = "EPAD"
    return W, tre

def mo_phong(cach, L, rng, dai=20.0):
    """Khách hỏi xong ở t=0, tool mất L giây. Khách chen vào ở thời điểm ngẫu nhiên; nửa số lần là ĐỔI yêu cầu."""
    chen = rng.uniform(0.5, 6.0); doi = rng.random() < 0.5
    loi_giu = 1.2 if cach != "im" else 0.0; xong = 0.4 + L
    im = max(0.0, xong - 0.4 - loi_giu)                                       # khoảng lặng dài nhất khách phải nghe
    if cach in ("im", "chặn"):                                                # kênh tool chiếm luôn trục thời gian
        dap = (xong - chen if chen < xong else 0.0) + 0.4                     # phải chờ tool xong mới nghe được
        cu = doi and chen < xong                                              # kết quả của yêu cầu cũ vẫn bị đọc ra
    else:                                                                     # tool chạy nền, frontend vẫn nghe
        dap, cu = 0.4, False
        if cach == "nền, không hủy": cu = doi and chen < xong
        im = min(im, 3.0)                                                     # sau 3 giây tự nói một câu cập nhật
    return im, dap, cu

if __name__ == "__main__":
    p = hf_hub_download("livekit/eot-bench-data", "data/es/validation-00000-of-00001.parquet", repo_type="dataset", local_dir="models/livekit/eot-bench-data")
    R = [r["words"] for r in pq.read_table(p, columns=["words"]).to_pylist() if r["words"]]
    W, _ = doc_thoai_noi_tam(next(r for r in R if 12 < len(r) and r[12]["end"] - r[0]["start"] < 5)); i = next(k for k, w in enumerate(W) if w not in ("PAD", "EPAD"))
    print("Dòng text ở 12,5 Hz (tiếng Tây Ban Nha):\n ", " ".join({"PAD": ".", "EPAD": ">"}.get(w, w) for w in W[max(0, i-2):i+48]))
    n = {"PAD": 0, "EPAD": 0, "chữ": 0}; tre = 0; tu = 0
    for r in R:
        W, t = doc_thoai_noi_tam(r); tre += t; tu += len(r)
        for w in W: n[w if w in n else "chữ"] += 1
    s = sum(n.values()); print(f"Trên {len(R)} lượt: " + ", ".join(f"{k} {v/s:.0%}" for k, v in n.items()) + f"; {tu} từ, bị đẩy trễ tổng {tre} khung")
    print("Mỗi khung Moshi dự đoán 1 text + 8 audio của mình + 8 audio của khách =", 1+8+8, "token;", int(17*12.5), "token/giây, dù không ai nói")
    print(f"Ngữ cảnh 5 phút: {int(300*12.5)} vị trí thời gian; nếu trải phẳng 17 dòng: {int(300*12.5*17)}\n")
    rng = np.random.default_rng(0)
    print("cách gọi tool        tool(s)  lặng p95   chờ khi chen lời p50/p95   đọc kết quả đã lỗi thời")
    for cach in ("im", "chặn", "nền, không hủy", "nền, có hủy"):
        for L in (1, 5):
            k = np.array([mo_phong(cach, L, rng) for _ in range(20000)], float)
            print(f"{cach:20} {L:>5} {np.percentile(k[:,0],95):>9.1f} s {np.median(k[:,1]):>12.1f} / {np.percentile(k[:,1],95):.1f} s {k[:,2].mean():>18.0%}")
