"""Mất gói với libopus thật: PLC, in-band FEC, DTX. Gọi thẳng thư viện C qua ctypes."""
import ctypes as ct, glob, os, sys
import numpy as np
import soundfile as sf
import av                                             # wheel PyAV có kèm libopus
from pesq import pesq

lib = ct.CDLL(glob.glob(os.path.join(os.path.dirname(av.__file__), ".dylibs", "libopus*"))[0])
lib.opus_get_version_string.restype = ct.c_char_p
for f in ("opus_encoder_create", "opus_decoder_create"): getattr(lib, f).restype = ct.c_void_p
lib.opus_encoder_ctl.argtypes = [ct.c_void_p, ct.c_int]     # hàm variadic: chỉ khai báo phần cố định
lib.opus_encode_float.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_int, ct.c_void_p, ct.c_int32]
lib.opus_decode_float.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_int32, ct.c_void_p, ct.c_int, ct.c_int]
SR, FR, VOIP = 16000, 320, 2048
SET = dict(bitrate=4002, fec=4012, loss=4014, dtx=4016)    # OPUS_SET_*_REQUEST trong opus_defines.h

def encode(x, **kw):
    e = lib.opus_encoder_create(SR, 1, VOIP, ct.byref(ct.c_int()))
    for k, v in kw.items():
        assert lib.opus_encoder_ctl(e, SET[k], ct.c_int(v)) == 0
    buf, out = ct.create_string_buffer(1500), []
    for i in range(len(x) // FR):
        fr = np.ascontiguousarray(x[i * FR : (i + 1) * FR], np.float32)
        n = lib.opus_encode_float(e, fr.ctypes.data, FR, buf, 1500); out.append(buf.raw[:n])
    return out

def decode(pk, lost, use_fec):
    d = lib.opus_decoder_create(SR, 1, ct.byref(ct.c_int())); y = []
    for i, p in enumerate(pk):
        o = np.zeros(FR, np.float32)
        if not lost[i]: lib.opus_decode_float(d, p, len(p), o.ctypes.data, FR, 0)
        elif use_fec and i + 1 < len(pk) and not lost[i + 1]:     # lấy bản dự phòng nằm trong gói sau
            lib.opus_decode_float(d, pk[i + 1], len(pk[i + 1]), o.ctypes.data, FR, 1)
        else: lib.opus_decode_float(d, None, 0, o.ctypes.data, FR, 0)   # PLC
        y.append(o)
    return np.concatenate(y)

def gilbert(n, p, burst, rng):                         # mất theo cụm, độ dài cụm trung bình = burst
    q, bad, s = 1 / burst, np.zeros(n, bool), False
    for i in range(n):
        s = (rng.random() > q) if s else (rng.random() < p * q / (1 - p)); bad[i] = s
    return bad

if __name__ == "__main__":
    print(lib.opus_get_version_string().decode())
    files = sorted(glob.glob(f"{sys.argv[1]}/84/*/*.flac"))[:8] + sorted(glob.glob(f"{sys.argv[1]}/3000/*/*.flac"))[:8]
    clips = [sf.read(f, dtype="float32")[0][: 10 * SR] for f in files]
    kbps = lambda pk: 8 * sum(map(len, pk)) / (len(pk) * 0.02) / 1000
    A = [encode(x, bitrate=24000) for x in clips]
    B = [encode(x, bitrate=24000, fec=1, loss=15) for x in clips]
    print(f"bitrate thật: không FEC {np.mean([kbps(p) for p in A]):.1f} kb/s, có FEC {np.mean([kbps(p) for p in B]):.1f} kb/s")
    print("PESQ-WB trung bình 16 đoạn (cao hơn là tốt)")
    print("mất gói  cụm   điền im lặng    PLC   FEC+PLC   gói cứu được bằng FEC")
    for p, burst in [(0, 1), (.05, 1), (.10, 1), (.20, 1), (.10, 3)]:
        r = np.random.default_rng(11); s = [[], [], []]; saved = tot = 0
        for x, a, b in zip(clips, A, B):
            bad = gilbert(len(a), p, burst, r) if p else np.zeros(len(a), bool)
            z = decode(a, bad, False); ref = x[: len(z)]
            zero = decode(a, np.zeros(len(a), bool), False); zero[np.repeat(bad, FR)] = 0
            for lst, y in zip(s, (zero, z, decode(b, bad, True))): lst.append(pesq(SR, ref, y, "wb"))
            saved += int(np.sum(bad[:-1] & ~bad[1:])); tot += int(bad.sum())
        print(f"{p:6.0%} {burst:5}   {np.mean(s[0]):10.2f} {np.mean(s[1]):8.2f} {np.mean(s[2]):8.2f}   {f'{saved}/{tot}' if tot else '-':>12}")
    x = clips[0]; quiet = np.concatenate([x, 1e-4 * np.random.default_rng(0).standard_normal(20 * SR).astype(np.float32)])
    for d in (0, 1):
        pk = encode(quiet, bitrate=24000, dtx=d); tail = pk[-900:]
        print(f"DTX={d}: 18 giây im lặng tốn {kbps(tail):.2f} kb/s, {sum(len(q) > 2 for q in tail)} gói có nội dung trên {len(tail)}")
