"""Bộ phát hiện deepfake tốt mà vẫn vô dụng khi đứng một mình: tỉ lệ nền quyết định."""
print("tỉ lệ giả   bắt được   báo nhầm   mỗi 100.000 cuộc: bắt / lọt / báo oan   trong số báo động, bao nhiêu % là giả thật")
for prev in (0.0001, 0.001, 0.01):
    for tpr, fpr in ((0.95, 0.05), (0.80, 0.005)):
        n = 100_000; tp, fn, fp = n * prev * tpr, n * prev * (1 - tpr), n * (1 - prev) * fpr
        print(f"{prev:8.2%} {tpr:10.0%} {fpr:10.1%} {tp:21.0f} / {fn:.0f} / {fp:<6.0f} {tp/(tp+fp):22.1%}")
