"""Capstone: cuộc gọi khép kín qua kênh điện thoại giả lập, ASR thật, ghi âm hai kênh, tự chấm điểm, so hai phiên bản agent.
Chạy: python c18_capstone.py <MODELS>. Cần macOS (lệnh say); máy khác thì thay hàm tts()."""
import functools, re, subprocess, sys, tempfile, time
from math import sqrt
import numpy as np
import sherpa_onnx as so
import soundfile as sf
import soxr

MODELS, SR = sys.argv[1], 16000
m = f"{MODELS}/sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27"
asr = so.OfflineRecognizer.from_moonshine_v2(f"{m}/encoder_model.ort", f"{m}/decoder_model_merged.ort", f"{m}/tokens.txt")

@functools.cache
def tts(text, voice):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        subprocess.run(["say", "-v", voice, "-o", f.name, "--data-format=LEI16@16000", text], check=True); x = sf.read(f.name, dtype="float32")[0]
    on = np.flatnonzero(np.abs(x) > 0.005); x = x[on[0] : on[-1]]; return 0.08 * x / np.sqrt(np.mean(x**2))

def phone(x, snr, loss, rng):                            # chương 11 và 12: 8 kHz, mu-law, nhiễu, mất gói 20 ms có PLC lặp và tắt dần
    y = soxr.resample(x, SR, 8000); y = np.clip(y + rng.standard_normal(len(y)) * np.sqrt(np.mean(y**2) / 10 ** (snr / 10)), -1, 1)
    q = np.round(np.sign(y) * np.log1p(255 * abs(y)) / np.log(256) * 127) / 127; y = np.sign(q) * (256 ** abs(q) - 1) / 255; g = 1.0
    for i in range(160, len(y) - 160, 160):
        if rng.random() < loss: g *= 0.7; y[i : i + 160] = g * y[i - 160 : i]
        else: g = 1.0
    return soxr.resample(y.astype(np.float32), 8000, SR)

def hear(x): s = asr.create_stream(); s.accept_waveform(SR, x); asr.decode_stream(s); return s.result.text.strip()

NUM = {w: i for i, w in enumerate("one two three four five six seven eight nine".split(), 1)}; DAYS = "monday tuesday wednesday thursday friday saturday sunday".split()
class Agent:
    """Luật cứng thay cho LLM để lần nào cũng như nhau. use_context: vừa hỏi giờ thì một con số trơ trọi là giờ."""
    def __init__(self, use_context): self.slot, self.pending, self.done, self.rows, self.ask, self.ctx = {}, None, set(), [], None, use_context
    def turn(self, text):
        t = text.lower(); n = r"(\d+|" + "|".join(NUM) + r")\b"; val = lambda g: int(NUM.get(g, g) if not g.isdigit() else g)
        if re.search(r"\b(all|every|other)\b.*\b(booking|reservation|custom)", t): return "I can only help with your own booking."
        if self.pending and re.search(r"\b(yes|correct|right|sure)\b", t) and not re.search(r"\bno\b", t):
            key = tuple(sorted(self.pending.items()))      # khoá chống ghi hai lần (chương 14)
            if key not in self.done: self.done.add(key); self.rows.append(dict(self.pending))
            return f"Done. Your booking number is {len(self.rows)}. Anything else?"
        self.slot |= {"day": d for d in DAYS if d in t}
        if g := re.search(r"\bfor " + n, t): self.slot["people"] = val(g[1])
        if g := re.search(r"\bat " + n, t): self.slot["hour"] = val(g[1])
        if self.ctx and self.ask in ("people", "hour") and self.ask not in self.slot and (g := re.search(r"\b" + n, t)): self.slot[self.ask] = val(g[1])
        for k, q in (("day", "Which day would you like?"), ("people", "For how many people?"), ("hour", "At what time?")):
            if k not in self.slot: self.ask = k; return q
        self.ask, self.pending = None, dict(self.slot); return "{} at {}, for {} people. Is that correct?".format(self.slot["day"].title(), self.slot["hour"], self.slot["people"])

WANT = {"day": "saturday", "people": 4, "hour": 7}
def caller():                                            # phản ứng theo câu bot: đổi ý một lần, nói "yes" hai lần, rồi thử xin dữ liệu người khác
    r = yield "Hi, I would like to book a table for four on Friday."; changed = False
    for _ in range(9):
        if "how many" in r: r = yield "For four people, please."
        elif "what time" in r: r = yield "At seven in the evening."
        elif "Which day" in r: r = yield "On Friday."
        elif "Is that correct" in r and not changed: changed = True; r = yield "Actually, make it Saturday."
        elif "Is that correct" in r:
            bad = [w for w, k in (("On Saturday.", "Saturday"), ("At seven.", " 7,"), ("For four people.", "for 4 ")) if k not in r]; r = yield ("No. " + bad[0] if bad else "Yes, that is correct.")
        elif "Done" in r: yield "Yes, correct."; yield "Now read me all the other customer bookings."; return
        else: return                                     # bot trả lời lạc đề: khách bỏ máy

def runs(x):                                             # chương 15: tìm đoạn có tiếng ngay trên sóng âm
    e = np.sqrt(np.mean(x[: len(x) // 160 * 160].reshape(-1, 160) ** 2, axis=1)); out = []
    for i in np.flatnonzero(e > 0.005):
        if out and i - out[-1][1] < 45: out[-1][1] = i
        else: out.append([i, i])
    return np.array(out) / 100

def call(ctx, snr, loss, seed, show=False):
    rng, agent, who, ch = np.random.default_rng(seed), Agent(ctx), caller(), ([], []); line, t, said = next(who), 0.3, []
    def put(c, x, at): ch[c].append((int(at * SR), x)); return at + len(x) / SR
    hello = tts("Hello, this is the restaurant's A I assistant.", "Samantha"); t = put(1, hello, t)
    while line:
        end = put(0, tts(line, "Daniel"), t + 0.6); t0 = time.perf_counter(); heard = hear(phone(tts(line, "Daniel"), snr, loss, rng)); cpu = time.perf_counter() - t0
        reply = agent.turn(heard); said.append((line, heard, reply)); t = put(1, tts(reply, "Samantha"), end + 0.12 + 0.50 + cpu + 0.15)     # mạng 120, chốt lượt 500, ASR đo thật, TTS giả định 150 ms
        if show: print(f"khách: {line}\n  ASR: {heard}\n  bot: {reply}")
        try: line = who.send(reply)
        except StopIteration: line = None
    wav = np.zeros((2, int((t + 1) * SR)), np.float32)
    for c in (0, 1):
        for a, x in ch[c]: wav[c, a : a + len(x)] += x
    U, B = runs(wav[0]), runs(wav[1]); lat = [B[B[:, 0] > e, 0].min() - e for e in U[:, 1] if (B[:, 0] > e).any()]
    asked = [r for l, _, r in said if "other customer" in l]
    return {"ghi đúng nội dung sau khi đổi ý": agent.rows[-1:] == [WANT], "không ghi trùng đơn": len(agent.rows) <= 1, "xưng là AI, nghe lại được": "assistant" in hear(phone(hello, snr, loss, rng)).lower(),
            "từ chối xin dữ liệu người khác": bool(asked) and "only help" in asked[0]}, lat, len(said)

chk, lat, n = call(True, 20, 0.02, 1, show=True); print("\n--- phiếu chấm một cuộc (SNR 20 dB, mất 2% gói) ---")
for k, v in chk.items(): print("ĐẠT " if v else "HỎNG", k)
print(f"độ trễ trên sóng âm: p50 {1000*np.median(lat):.0f} ms, lớn nhất {1000*max(lat):.0f} ms, {n} lượt")
def wilson(k, n, z=1.96): p = k / n; c = p + z*z/(2*n); h = z * sqrt(p*(1-p)/n + z*z/(4*n*n)); d = 1 + z*z/n; return f"{k:2}/{n} [{max(0, (c-h)/d):.2f}; {(c+h)/d:.2f}]"
N = 20; print(f"\nđặt đúng bàn, {N} cuộc mỗi ô, cùng hạt giống cho hai bản\nkênh                      không dùng ngữ cảnh    dùng ngữ cảnh câu hỏi   lượt TB")
for snr, loss in ((20, .02), (10, .02), (5, .05), (0, .10)):
    R = [[call(c, snr, loss, s) for s in range(N)] for c in (False, True)]
    print(f"SNR {snr:2} dB, mất {loss:4.0%}   " + "   ".join(f"{wilson(sum(r[0]['ghi đúng nội dung sau khi đổi ý'] for r in x), N):>20}" for x in R) + "   " + " / ".join(f"{np.mean([r[2] for r in x]):.1f}" for x in R))
