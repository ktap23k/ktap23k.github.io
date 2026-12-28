"""Ba cách xếp text và audio vào một chuỗi: đếm token, đo khi nào loa cạn âm thanh."""
import numpy as np
def ngan_sach(phut, hz, codebook, wpm=150, token_moi_tu=1.33):
    s = phut*60; text = wpm*phut*token_moi_tu
    return dict(text=int(text), phang=int(s*hz*codebook), theo_khung=int(s*hz))
print("Một phía nói liên tục 10 phút (150 từ/phút, 1,33 token/từ: giả định của người viết):")
print(f"{'biểu diễn':34}{'text':>7}{'audio dẹt':>12}{'audio 1 vị trí/khung':>22}{'khung/token text':>18}")
for ten, hz, q in (("Whisper encoder 50 Hz", 50, 1), ("semantic 25 Hz x1", 25, 1), ("Mimi 12,5 Hz x8", 12.5, 8), ("Qwen3-TTS 12,5 Hz x16", 12.5, 16), ("VibeVoice liên tục 7,5 Hz", 7.5, 1)):
    r = ngan_sach(10, hz, q); print(f"{ten:34}{r['text']:>7}{r['phang']:>12}{r['theo_khung']:>22}{r['theo_khung']/r['text']:>18.1f}")

def phat(n_text, m_audio, tok_s, hz, tong_audio=500, ti_le_can=None):
    """Xen kẽ N token text, M token audio trên một luồng. Trả về lúc có tiếng đầu tiên và tổng thời gian loa bị cạn."""
    t, da_co, bat_dau, can, phat_toi = 0.0, 0, None, 0.0, None
    text_con = int(np.ceil(tong_audio / hz * 150/60*1.33))
    while da_co < tong_audio:
        k = min(n_text, text_con); text_con -= k; t += k / tok_s
        for _ in range(m_audio):
            t += 1 / tok_s; da_co += 1
            if da_co == max(1, round(0.16*hz)): bat_dau = phat_toi = t       # đệm 160 ms rồi mới phát
            if bat_dau is not None and da_co > round(0.16*hz):
                phat_toi += 1/hz
                if t > phat_toi: can += t - phat_toi; phat_toi = t
    return bat_dau, can
print("\nXen kẽ N text : M audio, audio 25 token/giây, câu trả lời dài 20 giây:")
for n, m in ((5, 15), (13, 26), (1, 50), (70, 500)):
    for v in (30, 40, 80):
        b, c = phat(n, m, v, 25); print(f"  {n:>2}:{m:<3} model {v:>2} token/s -> tiếng đầu {b*1000:>5.0f} ms, loa cạn tổng {c:>5.2f} s")
