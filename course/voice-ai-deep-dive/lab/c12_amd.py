"""AMD chỉ dựa vào độ dài câu chào, ngưỡng mặc định của Twilio. Giọng tổng hợp macOS, 6 ngôn ngữ."""
import subprocess, tempfile
import numpy as np
import soundfile as sf

SPEECH_MS, END_SIL_MS, HOP = 2400, 1200, 20
CASES = [("người", "Samantha", "Hello?"), ("người", "Kyoko", "はい、もしもし。"), ("người", "Linh", "A lô, tôi nghe đây ạ."),
         ("người", "Anna", "Müller, guten Tag."), ("người", "Mónica", "¿Sí? ¿Dígame?"),
         ("người", "Daniel", "Good morning, Harper and Sons dental practice, this is James speaking, how can I help you today?"),
         ("người", "Kyoko", "お電話ありがとうございます。田中歯科クリニックでございます。"),
         ("máy", "Samantha", "Hi, you have reached Anna. I can't take your call right now. Please leave a message after the tone."),
         ("máy", "Thomas", "Bonjour, vous êtes bien sur la messagerie de Pierre. Laissez un message après le bip."),
         ("máy", "Linh", "Thuê bao quý khách vừa gọi hiện không liên lạc được. Xin quý khách vui lòng gọi lại sau."),
         ("máy", "Daniel", "It's Tom. [[slnc 1500]] Leave a message.")]

def tts(voice, text):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        subprocess.run(["say", "-v", voice, "-o", f.name, "--data-format=LEI16@8000", text], check=True)
        return sf.read(f.name, dtype="float32")[0]

def amd(x, sr=8000):
    """Trả (kết luận, thời điểm biết). Cộng dồn tiếng nói; im đủ lâu thì coi là người đang chờ."""
    x = np.concatenate([x, np.zeros(3 * sr)]); n = sr * HOP // 1000
    on = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1)) > 0.01
    speech = sil = 0
    for i, v in enumerate(on):
        if v: speech += HOP; sil = 0
        elif speech: sil += HOP
        if speech >= SPEECH_MS: return "máy", (i + 1) * HOP
        if speech and sil >= END_SIL_MS: return "người", (i + 1) * HOP
    return "không rõ", len(on) * HOP

ok = 0
for truth, voice, text in CASES:
    try: x = tts(voice, text)
    except subprocess.CalledProcessError: print("thiếu giọng", voice); continue
    got, ms = amd(x); ok += got == truth
    print(f"{'đúng' if got == truth else 'SAI ':4}  thật={truth:5} đoán={got:5} sau {ms/1000:4.1f}s  {text[:52]}")
print(f"đúng {ok}/{len(CASES)}")
