# モデルを一度だけ取り、指紋で確かめる (あとのジョブは、しまっておいたものを使う)
set -euo pipefail
mkdir -p "$MODELS"; cd "$MODELS"
B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fsSL --retry 4 -O $B/kokoro-v1.0.int8.onnx; curl -fsSL --retry 4 -O $B/voices-v1.0.bin
sha256sum -c <<'S'
6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb  kokoro-v1.0.int8.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin
S
python - <<'P'
from transformers import Wav2Vec2ForCTC
from faster_whisper import WhisperModel
Wav2Vec2ForCTC.from_pretrained("facebook/wav2vec2-lv-60-espeak-cv-ft", revision="ae45363bf3413b374fecd9dc8bc1df0e24c3b7f4")
for n in ("small.en", "base.en"): WhisperModel(n, device="cpu", compute_type="int8")
P
du -sh "$MODELS"
