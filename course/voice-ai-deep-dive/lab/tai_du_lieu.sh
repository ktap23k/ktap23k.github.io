#!/bin/sh
# Tải dữ liệu và model cho lab chương 10-18 vào thư mục hiện tại (sau giải nén: dữ liệu 131 MB, model 540 MB).
# Lab chương 1-9 tự tải model từ Hugging Face khi chạy.
set -eu
R=https://github.com/k2-fsa/sherpa-onnx/releases/download
mkdir -p models
tai() { curl -fL --retry 2 "$1" -o "$2.part" && mv "$2.part" "$2"; }      # hỏng giữa chừng thì không để lại file dở
if [ ! -d LibriSpeech/dev-clean-2 ]; then
  tai https://www.openslr.org/resources/31/dev-clean-2.tar.gz dev.tgz || tai https://openslr.trmal.net/resources/31/dev-clean-2.tar.gz dev.tgz
  tar xzf dev.tgz; rm dev.tgz
fi
lay() { [ -f "models/$2" ] || tai "$R/$1/$2" "models/$2"; }
goi() {
  [ -d "models/$2" ] && return
  tai "$R/$1/$2.tar.bz2" models/goi.tbz && tar xjf models/goi.tbz -C models && rm models/goi.tbz
}
goi asr-models sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27
goi asr-models sherpa-onnx-whisper-tiny.en
goi speaker-segmentation-models sherpa-onnx-pyannote-segmentation-3-0
goi speaker-segmentation-models sherpa-onnx-nemotron-3-diarization-int8-2026-12-21
goi speech-enhancement-models sherpa-onnx-voxlock-int8
lay speech-enhancement-models gtcrn_simple.onnx
lay speech-enhancement-models dpdfnet2.onnx
lay speaker-recongition-models 3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx   # tên thẻ viết sai chính tả từ phía dự án
echo "Xong. Ví dụ: python c10_aec.py LibriSpeech/dev-clean-2"
