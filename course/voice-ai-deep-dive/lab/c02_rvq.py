"""RVQ và FSQ từ đầu trên khung log-mel của tiếng nói thật, đo đúng bitrate và lỗi còn lại."""
import io, numpy as np, soundfile as sf, pyarrow.parquet as pq, librosa
from huggingface_hub import hf_hub_download
rng = np.random.default_rng(0)

def tieng_noi(lang, n):                           # eot-bench-data của LiveKit, CC BY 4.0
    p = hf_hub_download("livekit/eot-bench-data", f"data/{lang}/validation-00000-of-00001.parquet",
                        repo_type="dataset", local_dir="models/livekit/eot-bench-data")
    for r in pq.read_table(p, columns=["audio"]).slice(0, n).to_pylist():
        yield sf.read(io.BytesIO(r["audio"]["bytes"]), dtype="float32")[0]

def dac_trung(lang, n):                           # 12,5 khung/giây: gộp 8 khung mel 10 ms thành một vector
    ra = []
    for x in tieng_noi(lang, n):
        m = librosa.feature.melspectrogram(y=x, sr=16000, n_fft=400, hop_length=160, n_mels=40)
        m = np.log10(np.maximum(m, 1e-6)).T; m = m[:len(m)//8*8].reshape(-1, 320)
        ra.append(m[m.mean(1) > -4.5])            # bỏ khung im lặng
    return np.concatenate(ra)

def gan_nhat(x, C):
    d = (x**2).sum(1)[:, None] - 2 * x @ C.T + (C**2).sum(1)
    return d.argmin(1)

def kmeans(x, k, vong=12):
    C = x[rng.choice(len(x), k, replace=False)].copy()
    for _ in range(vong):
        a = gan_nhat(x, C); dem = np.bincount(a, minlength=k)
        tong = np.zeros_like(C); np.add.at(tong, a, x)
        C = np.where(dem[:, None] > 0, tong / np.maximum(dem, 1)[:, None], x[rng.choice(len(x), k)])
    return C

def rvq_hoc(x, tang, k):
    du, sach = x.copy(), []
    for _ in range(tang):
        C = kmeans(du, k); sach.append(C); du = du - C[gan_nhat(du, C)]   # tầng sau học PHẦN DƯ của tầng trước
    return sach

def rvq_ma(x, sach):
    du, ma, qua = x.copy(), [], []
    for C in sach:
        a = gan_nhat(du, C); ma.append(a); du = du - C[a]; qua.append(x - du)
    return np.stack(ma, 1), qua

def fsq(z, L):                                    # mỗi chiều bị chặn rồi làm tròn về L_i mức; không có codebook để học
    L = np.array(L); nua = (L - 1) / 2
    lech = np.where(L % 2 == 0, 0.5, 0.0)
    q = np.round(np.tanh(z) * nua - lech) + lech
    chi_so = ((q + nua).round().astype(int) * np.concatenate([[1], np.cumprod(L[:-1])])).sum(1)
    return q / nua, chi_so

def snr(x, y, tb): return 10 * np.log10(((x - tb)**2).sum() / ((x - y)**2).sum())

if __name__ == "__main__":
    hoc = np.concatenate([dac_trung(l, 250) for l in ("ja", "ko")]); thu = np.concatenate([dac_trung(l, 40) for l in ("es", "hi")])
    tb = hoc.mean(0); print("khung học (ja, ko):", len(hoc), "| khung thử (es, hi, chưa từng học):", len(thu))
    K = 256; sach = rvq_hoc(hoc - tb, 8, K); ma, qua = rvq_ma(thu - tb, sach); _, qh = rvq_ma(hoc - tb, sach)
    print("tầng  bit/s   SNR học   SNR thử   codeword dùng   perplexity")
    for q in range(8):
        p = np.bincount(ma[:, q], minlength=K) / len(ma); H = -(p[p > 0] * np.log(p[p > 0])).sum()
        print(f"{q+1:>3} {12.5*8*(q+1):>7.0f} {snr(hoc-tb, qh[q], 0):>8.2f} {snr(thu-tb, qua[q], 0):>9.2f} {(p>0).sum():>10}/{K} {np.exp(H):>11.0f}")
    print("một VQ duy nhất muốn có cùng 64 bit/khung cần 2^64 =", f"{2.0**64:.1e} codeword; RVQ chỉ lưu {8*K}")

    U, S, Vt = np.linalg.svd(hoc - tb, full_matrices=False)     # "encoder" tuyến tính: PCA
    print("\nFSQ trên các chiều PCA (encoder tuyến tính, không train đầu cuối):")
    for L in ([8, 6, 5], [8, 5, 5, 5], [8, 8, 8, 6, 5]):
        P = Vt[:len(L)]; sd = ((hoc - tb) @ P.T).std(0) * 1.2
        zq, idx = fsq((thu - tb) @ P.T / sd, L)
        y = np.arctanh(np.clip(zq, -.93, .93)) * sd @ P
        n = int(np.prod(L)); print(f"  L={L}: {n} mã, {np.log2(n):.1f} bit/khung, mã được dùng {len(set(idx))/min(n, len(idx)):.0%} (tính trên min(số mã, số khung)), SNR thử {snr(thu-tb, y, 0):.2f} dB")
