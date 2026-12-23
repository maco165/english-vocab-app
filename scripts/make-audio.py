# 会話・文章・聞き分けの音声を作る。public/audio/<鍵>.mp3 と src/data/audio.json (鍵の一覧)
# 使い方: node scripts/audio-list.mjs | <kokoro-onnx の入った python> scripts/make-audio.py <モデルのフォルダー>
#   kokoro-onnx 0.6.1 (MIT) と、Kokoro-82M v1.0 の重み (Apache 2.0): https://github.com/thewh1teagle/kokoro-onnx
#   モデルのフォルダーには kokoro-v1.0.int8.onnx と voices-v1.0.bin を置く。mp3 にするため ffmpeg が要る
# もうある音声は作らない。使わなくなった音声は消す
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f"{ROOT}/public/audio"

def key(voice, text):  # src/utils/voice.js の audioKey と同じ計算 (FNV-1a 32 ビット)
    h = 0x811C9DC5
    for b in f"{voice}|{text}".encode():
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"

items = {}
for voice, text in json.load(sys.stdin):
    k = key(voice, text)
    assert items.get(k, (voice, text)) == (voice, text), f"鍵が重なった: {text}"
    items[k] = (voice, text)
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f[:-4] not in items:
        os.remove(f"{OUT}/{f}")
todo = [k for k in items if not os.path.exists(f"{OUT}/{k}.mp3")]
print(f"全部 {len(items)}、これから作る {len(todo)}", flush=True)
if todo:
    from kokoro_onnx import Kokoro
    model = Kokoro(f"{sys.argv[1]}/kokoro-v1.0.int8.onnx", f"{sys.argv[1]}/voices-v1.0.bin")
for n, k in enumerate(todo, 1):
    voice, text = items[k]
    samples, rate = model.create(text, voice=voice, speed=0.9, lang="en-gb" if voice[0] == "b" else "en-us")
    tmp = f"{OUT}/{k}.part"
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
                    "-af", "loudnorm=I=-18:TP=-2,aresample=24000", "-c:a", "libmp3lame", "-b:a", "40k", "-f", "mp3", tmp],
                   input=samples.astype("float32").tobytes(), check=True)
    os.replace(tmp, f"{OUT}/{k}.mp3")
    if n % 25 == 0:
        print(n, flush=True)
# 途中で止めても使えるよう、できている分だけを一覧にする。一覧に無い文は、端末の読み上げになる
with open(f"{ROOT}/src/data/audio.json", "w") as f:
    f.write(json.dumps(sorted(k for k in items if os.path.exists(f"{OUT}/{k}.mp3"))) + "\n")
print("できた", flush=True)
