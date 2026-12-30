# 「聞く」で鳴らす音声を作る。public/audio/<鍵>.mp3
# 使い方: node scripts/audio-list.mjs | <python> scripts/make-audio.py <モデルのフォルダー> [何番目/いくつに分けるか]
#   読みだけを見るとき: node scripts/audio-list.mjs | <python> scripts/make-audio.py --read
#   要るもの: ffmpeg と scripts/audio-requirements.txt。モデルのフォルダーには kokoro-v1.0.int8.onnx と voices-v1.0.bin を置く
#   声は Kokoro-82M v1.0 (Apache 2.0) を kokoro-onnx (MIT) で、読みは misaki (Apache 2.0) で: https://github.com/thewh1teagle/kokoro-onnx https://github.com/hexgrad/misaki
# もうある音声は作らない (読み方や作り方を直したら、その音声を消してから走らせる)。使わなくなった音声は消す (分けて走らせるときは消さない)
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f"{ROOT}/public/audio"

def key(voice, text):  # src/utils/voice.js の audioKey と同じ計算 (FNV-1a 32 ビット)
    h = 0x811C9DC5
    for b in f"{voice}|{text}".encode():
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"

# 日付・年・部屋番号・記号は、英語の決まりどおりに読まれない (May 12 を May twelve と読む)。読むとおりの書き方に直して渡す
MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
ending = lambda day: "th" if day in ("11", "12", "13") else {"1": "st", "2": "nd", "3": "rd"}.get(day[-1], "th")
SPOKEN = [
    (r"\bMr\.", "Mister"), (r"\bMrs\.", "Missus"), (r"\bMs\.", "Miz"),
    (r"^(\d+):0(\d):(\d+) ", r"\1 oh \2 \3. "),                          # 記録の時刻: 10:02:11 → ten oh two eleven
    (r"(\d+):00\b", r"\1"), (r"(\d+):(\d\d)\b", r"\1 \2"),               # 2:00 → two、2:15 → two fifteen
    (r"\b192\.0\.2\.(\d+)", r"one ninety-two dot zero dot two dot \1"),
    (r"(?<=[a-z]{2})\.(?=[a-z]{3})", " dot "),                             # backup.example.com
    (r"(^|\s)--(?=\w)", r"\1dash dash "), (r"(^|\s)-(?=\w)", r"\1dash "),
    (rf"\b({MONTHS}) (\d\d?)\b", lambda m: f"{m[1]} {m[2]}{ending(m[2])}"),  # May 12 → May twelfth
    (r"\bin (1\d)(\d\d)\b", r"in \1 \2"),                               # in 1620 → sixteen twenty
    (r"\b(room|Room|error) (\d)0(\d)\b", r"\1 \2 oh \3"),               # room 305 → three oh five
    (r"\b(\d+)\.0\b", r"\1 point zero"),                                # 7.0 → seven point zero
]
# つづりが同じで読みの違う語 (read・use・transfer など) は、misaki が品詞を見て読み分ける。まちがえる所だけ、読みを書いてある
READINGS = json.load(open(f"{ROOT}/scripts/audio-readings.json"))

def read_text(g2p, text):
    said = text
    for pattern, put in SPOKEN:
        said = re.sub(pattern, put, said)
    for word, sound in {**READINGS["words"], **READINGS["texts"].get(text, {})}.items():
        said = re.sub(rf"(?<![\w/-]){word}(?![\w'-])", f"[{word}](/{sound}/)", said)
    sounds = g2p(said)[0].replace("hw", "w")
    # a.m. や p.m. で終わる文は、文の終わりの点が消える
    return sounds + text[-1] if text[-1] in ".?!" and sounds[-1] not in ".?!”" else sounds

# 単語 1 つは、画面に出す発音記号のとおりに読む。Kokoro の記号では、二重母音と ʧ ʤ が 1 文字で、強さの印は母音の前に付く
IPA = [("t͡ʃ", "ʧ"), ("d͡ʒ", "ʤ"), ("eɪ", "A"), ("aɪ", "I"), ("aʊ", "W"), ("ɔɪ", "Y"), ("oʊ", "O"), ("ɝ", "ɜɹ"), ("ɚ", "əɹ")]
VOWEL = "AIWYOiuæɑɔɛɜɪʊʌ"

def read_word(ipa):
    sounds = ipa.strip("/")
    for wrong, right in IPA:
        sounds = sounds.replace(wrong, right)
    sounds = re.sub(rf"([ˈˌ])([^{VOWEL}əˈˌ ]*)", r"\2\1", sounds)
    if not re.search("[ˈˌ]", sounds):  # 1 音節の語には、強さの印が無い
        sounds = re.sub(rf"([{VOWEL}])", r"ˈ\1", sounds)
    sounds = re.sub(rf"(?<=[{VOWEL}əɹ])t(?=[iəɪ](?!n))", "T", sounds)  # water の t は、軽くはじく (button の t は、はじかない)
    return re.sub(r"(?<=[^AIWYOiuæɑɔɛɜɪʊʌəɹ ])ə(?=l)", "ᵊ", sounds)

# このモデルは短い文が苦手で (公式の VOICES.md: 10〜20 記号より短いと弱い)、単語 1 つだと cup が cap に聞こえることがある。
# 単語と、文でない言い方は、「The word is:」に続けて言わせて、その後ろだけを切り出す
LEADS = {"": "ðə wˈɜɹd ɪz: ", "next": "ðə nˈɛkst wˈɜɹd ɪz: ", "say": "plˈiz sˈA ðə wˈɜɹd: ", "alone": ""}
# できた音声は音声認識に聞かせ、別の語に聞こえたものは作り方を替えて作り直し、はっきり聞こえた作り方を audio-takes.json に書いてある。
# 数字は、声の調子の行 (文の長さごとに 1 行ずつある)。next と say は別の文に続けたもの、alone は 1 語だけで言わせたもの。
# 聞き分けの組の語は同じ作り方にそろえる (片方だけ変えると、長さで答えが分かってしまう)
TAKES = json.load(open(f"{ROOT}/scripts/audio-takes.json"))

def load(folder):  # 語の始まる所が分かるように、モデルが途中で計算している「音ごとの長さ」を、出力に足す
    import onnx
    from kokoro_onnx import Kokoro
    model = onnx.load(f"{folder}/kokoro-v1.0.int8.onnx")
    model.graph.node.append(onnx.helper.make_node("Identity", ["/encoder/Cast_output_0"], ["duration"]))
    model.graph.output.append(onnx.helper.make_tensor_value_info("duration", onnx.TensorProto.INT64, None))
    with tempfile.TemporaryDirectory() as d:
        onnx.save(model, f"{d}/timed.onnx")
        return Kokoro(f"{d}/timed.onnx", f"{folder}/voices-v1.0.bin")

def make(model, voice, sounds, take, path):
    way, row = re.fullmatch(r"(next|say|alone|) ?(\d*)", str(take or "")).groups()
    lead = "" if sounds[-1] in ".?!”" else LEADS[way]
    rows = model.get_voice_style(voice)
    x, rate, spoken = model.create_timed(lead + sounds + "." * bool(lead), voice=rows[[int(row) - 1] * len(rows)] if row else rows,
                                         speed=0.9, is_phonemes=True, sentence_pause=0, clause_pause=0)
    if lead:  # 「:」の間の、いちばん静かな所で切る
        start, first, step = int(spoken[len(lead) - 2].start * rate), int(spoken[len(lead)].start * rate), rate // 200
        x = x[min(range(start, first, step), key=lambda i: float((x[i:i + step] ** 2).sum())):]
    # 母音で始まる語は、声の出だしの一瞬だけが強く出て、それに合わせて全体が小さくなる。飛び抜けた山を抑えてから、音量をそろえる
    frame = rate // 100
    peaks = sorted((float(abs(x[i:i + frame]).max()) for i in range(0, len(x), frame)), reverse=True)
    limit = min(1, 1.12 * peaks[min(4 + sum(p > peaks[0] / 30 for p in peaks) // 50, len(peaks) - 1)] / peaks[0])
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
                    "-af", f"alimiter=limit={max(limit, 0.07):.4f}:attack=2:release=20:level=0,loudnorm=I=-18:TP=-2,aresample=24000",
                    "-c:a", "libmp3lame", "-b:a", "40k", "-f", "mp3", f"{path}.part"],
                   input=(x / peaks[0]).astype("float32").tobytes(), check=True)
    os.replace(f"{path}.part", path)

def readers():
    from misaki import en, espeak
    return {v: en.G2P(trf=False, british=v == "b", fallback=espeak.EspeakFallback(british=v == "b")) for v in "ab"}

def main(folder, part="1/1"):
    items = {}
    for voice, text, *ipa in json.load(sys.stdin):
        k = key(voice, text)
        assert items.get(k, (voice, text))[:2] == (voice, text), f"鍵が重なった: {text}"
        items[k] = (voice, text, *ipa)
    if folder == "--read":
        g2p = readers()
        for voice, text, *ipa in items.values():
            print(json.dumps([voice, text, read_word(*ipa) if ipa else read_text(g2p[voice[0]], text)], ensure_ascii=False))
        return
    os.makedirs(OUT, exist_ok=True)
    if part == "1/1":
        for f in os.listdir(OUT):
            if f[:-4] not in items:
                os.remove(f"{OUT}/{f}")
    at, of = map(int, part.split("/"))
    todo = [k for k in items if not os.path.exists(f"{OUT}/{k}.mp3")][at - 1 :: of]
    print(f"全部 {len(items)}、これから作る {len(todo)}", flush=True)
    if not todo:
        return
    model, g2p = load(folder), readers()
    for n, k in enumerate(todo, 1):
        voice, text, *ipa = items[k]
        make(model, voice, read_word(*ipa) if ipa else read_text(g2p[voice[0]], text), TAKES[voice].get(text), f"{OUT}/{k}.mp3")
        if n % 25 == 0:
            print(n, flush=True)
    print("できた", flush=True)

if __name__ == "__main__":
    main(*sys.argv[1:])
