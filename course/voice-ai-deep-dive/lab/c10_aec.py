"""Khử vọng bằng NLMS: hội tụ, hai người cùng nói, méo loa. Âm thanh thật từ LibriSpeech."""
import glob, sys
import numpy as np
import soundfile as sf

SR, rng = 16000, np.random.default_rng(0)
ROOT = sys.argv[1]                                  # thư mục LibriSpeech/dev-clean-2

def speech(spk, sec):
    out = np.concatenate([sf.read(f, dtype="float32")[0] for f in sorted(glob.glob(f"{ROOT}/{spk}/*/*.flac"))[:6]])
    out = out[: sec * SR]
    return 0.1 * out / np.sqrt(np.mean(out**2))

def room(ms_delay=30, t60=0.2, n=3200):
    """Đáp ứng xung giả lập: trễ trực tiếp rồi đuôi phản xạ tắt dần 60 dB sau t60 giây."""
    h = rng.standard_normal(n) * 10 ** (-3 * np.arange(n) / SR / t60)
    h[0] = 3.0
    h = np.concatenate([np.zeros(ms_delay * SR // 1000), h])
    return (0.5 * h / np.sqrt(np.sum(h**2))).astype(np.float32)

def nlms(far, mic, taps=2048, mu=0.5, freeze=None):
    """e = mic - w.x ; w += mu * e * x / (|x|^2 + eps). freeze[n]=True thì ngừng học."""
    x = np.concatenate([np.zeros(taps - 1, np.float32), far])
    w, e = np.zeros(taps, np.float32), np.empty_like(mic)
    p = 0.0
    for n in range(len(mic)):
        seg = x[n : n + taps]                       # seg[-1] là mẫu mới nhất
        p = float(seg @ seg) if n % 512 == 0 else p + float(seg[-1]) ** 2 - (float(x[n - 1]) ** 2 if n else 0.0)
        e[n] = mic[n] - w @ seg
        if freeze is None or not freeze[n]:
            w += (mu * e[n] / (p + 1e-2)) * seg
    return e

def geigel(far, mic, taps=2048, thr=1.0, hold=1600):
    """Double-talk khi |mic| > thr * max|far| trong cửa sổ gần đây, giữ thêm 100 ms."""
    from scipy.ndimage import maximum_filter1d
    peak = maximum_filter1d(np.abs(far), taps, origin=taps // 2 - 1)
    dt = np.abs(mic) > thr * np.maximum(peak, 1e-4)
    return maximum_filter1d(dt.astype(np.uint8), hold, origin=-(hold // 2 - 1)).astype(bool) | dt

db = lambda a, b: 10 * np.log10(np.mean(a**2) / (np.mean(b**2) + 1e-12))

bot, user = speech(84, 16), speech(3000, 4)
h = room()
near = np.zeros_like(bot); near[8 * SR : 12 * SR] = user    # giây 8-12: hai bên cùng nói
noise = 1e-4 * rng.standard_normal(len(bot)).astype(np.float32)
echo = np.convolve(bot, h)[: len(bot)].astype(np.float32)
clip = np.convolve(np.tanh(6 * bot) / 6, h)[: len(bot)].astype(np.float32)   # loa rẻ bị méo

S = lambda a, b: slice(a * SR, b * SR)
print("cấu hình                      ERLE 0-1s  1-3s   5-8s  12-16s | lỗi dư so với giọng khách 8-12s (dB)")
for name, ec, fr in [("tuyến tính, học liên tục", echo, None), ("tuyến tính, dừng khi 2 người nói", echo, "g"),
                     ("loa méo, dừng khi 2 người nói", clip, "g")]:
    mic = ec + near + noise
    e = nlms(bot, mic, freeze=geigel(bot, mic) if fr else None)
    erle = [db(ec[S(a, b)], (e - near)[S(a, b)]) for a, b in ((0, 1), (1, 3), (5, 8), (12, 16))]
    dist = db((e - near)[S(8, 12)], near[S(8, 12)])
    print(f"{name:32} " + " ".join(f"{v:6.1f}" for v in erle) + f" | {dist:6.1f}")
mic = echo + near + noise
short = nlms(bot, mic, taps=512, freeze=geigel(bot, mic))
print(f"{'lọc 32 ms, phòng vọng 200 ms':32} " + " ".join(f"{db(echo[S(a,b)], (short-near)[S(a,b)]):6.1f}" for a, b in ((0,1),(1,3),(5,8),(12,16))))
late = np.concatenate([np.zeros(200 * SR // 1000, np.float32), echo])[: len(echo)]
lost = nlms(bot, late + near + noise, freeze=geigel(bot, late + near + noise))
print(f"{'tham chiếu lệch thêm 200 ms':32} " + " ".join(f"{db(late[S(a,b)], (lost-near)[S(a,b)]):6.1f}" for a, b in ((0,1),(1,3),(5,8),(12,16))))
