"""Khoá vào người nói chính: một người khác nói chen ngay từ đầu. Đo WER và phần chữ của người lạ lọt vào."""
import glob, os, sys, time
import numpy as np
import sherpa_onnx as so
import soundfile as sf

ROOT, MODELS = sys.argv[1], sys.argv[2]; SR = 16000
m = f"{MODELS}/sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27"
asr = so.OfflineRecognizer.from_moonshine_v2(f"{m}/encoder_model.ort", f"{m}/decoder_model_merged.ort", f"{m}/tokens.txt")
def hear(x):
    s = asr.create_stream(); s.accept_waveform(SR, x.astype(np.float32)); asr.decode_stream(s); return s.result.text
def norm(s): return "".join(c if c.isalnum() or c == " " else ("" if c == "'" else " ") for c in s.lower()).split()
def edits(r, h):
    d = list(range(len(h) + 1))
    for i, a in enumerate(r, 1):
        p, d = d, [i]
        for j, b in enumerate(h, 1): d.append(min(p[j] + 1, d[j - 1] + 1, p[j - 1] + (a != b)))
    return d[-1]
def utts(spk):
    out = []
    for t in sorted(glob.glob(f"{ROOT}/{spk}/*/*.trans.txt")):
        for l in open(t):
            k, txt = l.strip().split(" ", 1); f = f"{os.path.dirname(t)}/{k}.flac"
            if os.path.exists(f): out.append((f, txt.lower()))
    return out

v = f"{MODELS}/sherpa-onnx-voxlock-int8"
emb = so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(f"{MODELS}/3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx"))
def embed(x):
    s = emb.create_stream(); s.accept_waveform(SR, x.astype(np.float32)); s.input_finished(); e = np.array(emb.compute(s)); return e / np.linalg.norm(e)

pairs = [("84", "3000"), ("3000", "5694"), ("5694", "5895"), ("5895", "7850"), ("7850", "84"), ("6241", "5694"), ("7976", "6241"), ("84", "7976")]
err = {}; words = 0; same, diff, cost, sec = [], [], 0, 0
for a, b in pairs:
    ua, ub = utts(a), utts(b)
    enroll = np.concatenate([sf.read(f, dtype="float32")[0] for f, _ in ua[:2]])[: 6 * SR]    # mẫu giọng 6 giây lấy từ câu khác
    sf.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), "_enroll.wav"), enroll, SR)
    iso = so.OfflineSpeechDenoiser(so.OfflineSpeechDenoiserConfig(model=so.OfflineSpeechDenoiserModelConfig(num_threads=1,
          voxlock=so.OfflineSpeechDenoiserVoxLockModelConfig(f"{v}/enroll.onnx", f"{v}/chunk_int8.onnx", os.path.join(os.path.dirname(os.path.abspath(__file__)), "_enroll.wav")))))
    e0 = embed(enroll)
    good = [(f, t) for f, t in ua[2:] if 4 < sf.info(f).duration < 12][:4]; other = [f for f, _ in ub if sf.info(f).duration > 5][:4]
    for (f, ref), g in zip(good, other):
        x, z = sf.read(f, dtype="float32")[0], np.resize(sf.read(g, dtype="float32")[0], sf.info(f).frames)
        z = z * np.sqrt(np.mean(x**2) / np.mean(z**2)); r = norm(ref); words += len(r)
        same.append(float(embed(x) @ e0)); diff.append(float(embed(z) @ e0))
        for name, mix in (("một mình", x), ("người lạ nhỏ hơn 10 dB", x + 0.316 * z), ("người lạ to ngang", x + z)):
            t0 = time.perf_counter(); y = np.asarray(iso.run(mix.astype(np.float32), SR).samples); cost += time.perf_counter() - t0; sec += len(x) / SR
            for way, sig in (("nghe thẳng", mix), ("qua VoxLock", y)): err[name, way] = err.get((name, way), 0) + edits(r, norm(hear(sig)))
os.remove(os.path.join(os.path.dirname(os.path.abspath(__file__)), "_enroll.wav"))
print(f"{len(same)} câu, {words} từ, {len(pairs)} cặp người\nWER %                     nghe thẳng   qua VoxLock")
for n in ("một mình", "người lạ nhỏ hơn 10 dB", "người lạ to ngang"): print(f"{n:26}{100*err[n,'nghe thẳng']/words:9.1f} {100*err[n,'qua VoxLock']/words:13.1f}")
print(f"VoxLock int8, 1 luồng CPU: RTF {cost/sec:.2f}")
print(f"độ giống embedding với mẫu giọng: cùng người thấp nhất {min(same):.2f}, khác người cao nhất {max(diff):.2f}")
