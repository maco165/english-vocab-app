# 会話・文章・聞き分けの音声を作る。public/audio/<鍵>.mp3 と src/data/audio.json (鍵の一覧)
# 使い方: node scripts/audio-list.mjs | <kokoro-onnx の入った python> scripts/make-audio.py <モデルのフォルダー>
#   kokoro-onnx 0.6.1 (MIT) と、Kokoro-82M v1.0 の重み (Apache 2.0): https://github.com/thewh1teagle/kokoro-onnx
#   モデルのフォルダーには kokoro-v1.0.int8.onnx と voices-v1.0.bin を置く。mp3 にするため ffmpeg が要る
# もうある音声は作らない。使わなくなった音声は消す
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f"{ROOT}/public/audio"

def key(voice, text):  # src/utils/voice.js の audioKey と同じ計算 (FNV-1a 32 ビット)
    h = 0x811C9DC5
    for b in f"{voice}|{text}".encode():
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"

# 声の合成は、日付・年・部屋番号・記号を、英語の決まりどおりに読まない (May 12 を May twelve と読む)。読むとおりの書き方に直して渡す
MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
ending = lambda day: "th" if day in ("11", "12", "13") else {"1": "st", "2": "nd", "3": "rd"}.get(day[-1], "th")
SPOKEN = [
    (r"\bMr\.", "Mister"), (r"\bMrs\.", "Missus"), (r"\bMs\.", "Miz"),
    (r"^(\d+):0(\d):(\d+) ", r"\1 oh \2 \3. "),                          # 記録の時刻: 10:02:11 → ten oh two eleven
    (r"(\d+):00\b", r"\1"), (r"(\d+):(\d\d)\b", r"\1 \2"),               # 2:00 → two、2:15 → two fifteen
    (r"\b192\.0\.2\.(\d+)", r"one ninety-two dot zero dot two dot \1"),
    (r"(?<=[a-z]{2})\.(?=[a-z]{3})", " dot "),                             # backup.example.com
    (r"(^|\s)--(?=\w)", r"\1dash dash "), (r"(^|\s)-(?=\w)", r"\1dash "),
    (rf"\b({MONTHS}) (\d+)", lambda m: f"{m[1]} {m[2]}{ending(m[2])}"),    # May 12 → May twelfth
    (r"\bin (1\d)(\d\d)\b", r"in \1 \2"),                               # in 1620 → sixteen twenty
    (r"\b(room|Room|error) (\d)0(\d)\b", r"\1 \2 oh \3"),               # room 305 → three oh five
]
# つづりが同じで読みの違う語。動詞の excuse と use は、終わりが濁る。didn't と wasn't は、dnt・znt のままだと n't が消えて、逆の意味に聞こえる
SOUNDS = [
    ("skjˈuːs mˌiː", "skjˈuːz mˌiː"), ("jˈuːs dˈæʃ", "jˈuːz dˈæʃ"), ("nˌɑːt pɚfˈɛkt", "nˌɑːt pˈɜːfɛkt"),
    ("dˈɪdnt", "dˈɪdənt"), ("wˌɒznt", "wˌɒzənt"),
]

def phonemes(model, voice, text):
    for pattern, put in SPOKEN:
        text = re.sub(pattern, put, text)
    lang = "en-gb" if voice[0] == "b" else "en-us"
    sounds = model.tokenizer.phonemize(text, lang)
    for wrong, right in SOUNDS:
        sounds = sounds.replace(wrong, right)
    return sounds, lang

# このモデルは短い文が苦手で (公式の VOICES.md: 10〜20 記号より短いと弱い)、単語 1 つだと mouth が mouse に、bag が bug に聞こえる。
# 声の調子は文の長さごとに 1 行ずつあるので、単語 1 つには長い文の行を使う。それでもまぎらわしい語と、聞き取りにくかった短い文は、
# いくつかの行で作って音声認識に聞かせ、いちばんはっきり聞き分けられた行を audio-takes.json に書いてある
LONG = 100
TAKES = json.load(open(f"{ROOT}/scripts/audio-takes.json"))

def style(model, voice, text):
    rows = model.get_voice_style(voice)
    row = TAKES[voice].get(text, None if " " in text else LONG)
    return rows if row is None else rows[[row - 1] * len(rows)]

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
    sounds, lang = phonemes(model, voice, text)
    samples, rate = model.create(sounds, voice=style(model, voice, text), speed=0.9, lang=lang, is_phonemes=True)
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
