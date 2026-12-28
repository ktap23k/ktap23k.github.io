"""Tự chạy hay thuê API: mức sử dụng quan trọng ngang giá niêm yết. MỌI GIÁ Ở ĐÂY LÀ GIẢ ĐỊNH."""

def erlang_b(c, a):
    b = 1.0
    for k in range(1, c + 1): b = a * b / (k + a * b)
    return b

def slots(a, block=0.001):                               # số phiên đồng thời phải giữ để dưới 0,1% cuộc bị từ chối
    c = 1
    while erlang_b(c, a) > block: c += 1
    return c

GPU_HOUR, PER_GPU, API_MIN, OPS_MONTH = 2.5, 60, 0.010, 4000     # đô la/giờ, phiên/GPU, đô la/phút, công vận hành/tháng
PROFILE = [0.05]*8 + [0.6, 1, 1, .9, .7, .8, 1, 1, .9, .6] + [.3]*3 + [.1]*3      # tải theo giờ trong ngày so với đỉnh
print("đỉnh (phiên)   phút/tháng   GPU giữ sẵn   dùng thật   tự chạy $/tháng   API $/tháng")
for peak in (20, 100, 400, 2000):
    minutes = peak * sum(PROFILE) * 60 * 30; g = max(2, -(-slots(peak) // PER_GPU) + 1)          # +1 máy dự phòng, tối thiểu 2
    own = g * GPU_HOUR * 730 + OPS_MONTH; util = peak * sum(PROFILE) / 24 / (g * PER_GPU)
    print(f"{peak:8} {minutes:16,.0f} {g:10} {util:13.0%} {own:15,.0f} {minutes*API_MIN:14,.0f}")
