"""Đo độ trễ trả lời từ file ghi âm hai kênh, rồi so với con số mà log của server sẽ báo."""
import glob, sys
import numpy as np
import soundfile as sf

SR, HOP = 16000, 160                                     # khung 10 ms
rng = np.random.default_rng(9)

def trim(x, thr=0.01):
    e = np.sqrt(np.mean(x[: len(x) // HOP * HOP].reshape(-1, HOP) ** 2, axis=1)); on = np.flatnonzero(e > thr)
    return x[on[0] * HOP : (on[-1] + 1) * HOP]

clips = [0.08 * c / np.sqrt(np.mean(c**2)) for c in (sf.read(f, dtype="float32")[0] for f in sorted(glob.glob(f"{sys.argv[1]}/84/*/*.flac"))[:12])]
clips = [trim(c[: 4 * SR]) for c in clips]

def call(turns=12):
    """Dựng cuộc gọi có đáp án: người dùng nói, server xử lý, tiếng bot tới tai sau các chặng server không thấy."""
    user, bot, truth, log, t = [np.zeros(0)], [np.zeros(0)], [], [], 0.5
    n = int(turns * 7.5 * SR); user, bot = np.zeros(n), np.zeros(n)
    for i in range(turns):
        c = clips[i % len(clips)]; a = int(t * SR); user[a : a + len(c)] = c; end = t + len(c) / SR
        uplink, eot, think = 0.06, rng.normal(0.45, 0.08), rng.lognormal(-0.7, 0.35)
        lead, downlink = rng.choice([0.02, 0.18, 0.30]), 0.06 + rng.gamma(2, 0.015)     # lead: im lặng TTS đặt ở đầu file
        log.append(think)                                 # server: từ "chốt lượt" tới "gửi byte âm thanh đầu tiên"
        lat = uplink + eot + think + lead + downlink; truth.append(lat); s = int((end + lat) * SR); b = clips[(i + 5) % len(clips)][: int(1.2 * SR)]
        bot[s : s + len(b)] = 0.6 * b; t = end + lat + len(b) / SR + rng.uniform(0.5, 0.9)
    return user + 2e-4 * rng.standard_normal(n), bot + 2e-4 * rng.standard_normal(n), np.array(truth), np.array(log)

def segments(x, thr_db=15, gap=0.35, min_on=0.08):
    """Đoạn có tiếng: ngưỡng so với nền của chính kênh đó; khoảng hở ngắn hơn gap coi là cùng một lượt."""
    e = 20 * np.log10(np.sqrt(np.mean(x[: len(x) // HOP * HOP].reshape(-1, HOP) ** 2, axis=1)) + 1e-9)
    idx = np.flatnonzero(e > np.percentile(e, 10) + thr_db); out = []
    for i in idx:
        if out and i - out[-1][1] <= gap * 100: out[-1][1] = i + 1
        else: out.append([i, i + 1])
    return [(a / 100, b / 100) for a, b in out if b - a >= min_on * 100]

user, bot, truth, log = call(); U, B = segments(user), segments(bot); got, used = [], -1.0
for a, _ in B:
    ends = [e for s, e in U if s < a]
    if ends and max(ends) != used:                        # chỉ tính đoạn đầu tiên của bot sau mỗi lượt khách
        used = max(ends); got.append(a - used)            # âm nghĩa là bot nói đè lên khách
got = np.array(got); p = lambda x: f"p50 {np.percentile(x,50)*1000:5.0f}  p95 {np.percentile(x,95)*1000:5.0f} ms"
print(f"{len(got)} lượt tìm thấy trên {len(truth)} lượt thật")
print("đáp án (tai người nghe)       ", p(truth)); print("đo từ sóng âm hai kênh        ", p(got)); print("log server: chốt lượt -> byte 1", p(log))
if len(got) == len(truth): print(f"sai số phép đo sóng: trung bình {1000*np.mean(got-truth):+.0f} ms, lớn nhất {1000*np.max(abs(got-truth)):.0f} ms")
