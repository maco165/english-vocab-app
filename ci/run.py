# 単語 1 つを、文の中で言わせて切り出す実験。使い方: try3.py <担当> <いくつに分けるか>
import json, math, os, subprocess, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from judge import Phones, Whisper, units, same
at, of = int(sys.argv[1]), int(sys.argv[2]); C = os.path.dirname(os.path.abspath(__file__)); M = os.environ["MODELS"]; ROOT = os.path.dirname(C)
import onnx; from kokoro_onnx import Kokoro
g = onnx.load(f"{M}/kokoro-v1.0.int8.onnx"); g.graph.node.append(onnx.helper.make_node("Identity", ["/encoder/Cast_output_0"], ["duration"])); g.graph.output.append(onnx.helper.make_tensor_value_info("duration", onnx.TensorProto.INT64, None)); onnx.save(g, "/tmp/timed.onnx")
plain, timed = Kokoro(f"{M}/kokoro-v1.0.int8.onnx", f"{M}/voices-v1.0.bin"), Kokoro("/tmp/timed.onnx", f"{M}/voices-v1.0.bin"); rows = plain.get_voice_style("af_heart"); assert timed.has_timings
pick = lambda n: rows if n is None else rows[[n - 1] * len(rows)]
def say(lead, word, end, row):  # lead の後ろの word だけを、いちばん静かな所で切り出す
    x, r, t = timed.create_timed(lead + word + end, voice=pick(row), speed=0.9, is_phonemes=True, sentence_pause=0, clause_pause=0)
    if not lead: return x, None
    n = len(lead); a, b = int(t[n - 2].start * r), int((t[n].start + 0.02) * r); h = 120; e = [float(np.sqrt((x[i : i + h] ** 2).mean())) for i in range(a, max(a + h, b - h), h)]; c = a + int(np.argmin(e)) * h
    y = x[c:].copy(); y[:h] *= np.linspace(0, 1, h, dtype=np.float32); return y, [round((b - a) / r, 3), round(20 * math.log10(min(e) / float(np.abs(x).max()) + 1e-9), 1), round(t[n].start - c / r, 3)]
def save(x, path):
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", "loudnorm=I=-18:TP=-2,aresample=24000", "-c:a", "libmp3lame", "-b:a", "40k", path], input=x.astype("float32").tobytes(), check=True)
wave = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout, np.float32)
os.makedirs("out", exist_ok=True); ph = Phones(f"{C}/vocab.json"); wh = Whisper("small.en"); same_sound = json.load(open(f"{C}/same.json")); N = json.load(open(f"{C}/near.json"))["near"]
# 聞き手に渡すとき、前に入れる「The word is,」
x, r, t = timed.create_timed("ðə wˈɜɹd ɪz, ˈæpᵊl.", voice=rows, speed=0.9, is_phonemes=True, sentence_pause=0, clause_pause=0); save(x[: int(t[11].start * r)], "out/lead.mp3"); HEAD = np.concatenate([wave("out/lead.mp3"), np.zeros(2400, np.float32)])
LEAD = {"is,": "ðə wˈɜɹd ɪz, ", "is.": "ðə wˈɜɹd ɪz. ", "is:": "ðə wˈɜɹd ɪz: ", "is—": "ðə wˈɜɹd ɪz — ", "say,": "sˈA, ", "next,": "ðə nˈɛkst wˈɜɹd ɪz, "}
def judge(path, q):
    w = wave(path); true = units(q["ipa"]); near = [units(p) for p in q["near"]]; out = {"sec": round(len(w) / 16000, 2), "loud": round(20 * math.log10(max(float(np.sqrt((w[i : i + 800] ** 2).mean())) for i in range(0, max(1, len(w) - 800), 160)) + 1e-9), 1)}
    full = np.concatenate([HEAD, w]); cut = (len(HEAD) + 4000) // 320
    for k, lp in (("one", ph.listen(w)), ("ctx", ph.listen(full)[max(0, cut - 6):])):
        s = ph.score(lp, [true] + near); h = ph.heard(lp); out[k] = {"ctc": round(s[0] / max(1, len(true)), 3), "gap": round(s[0] - max(s[1:]), 2) if near else None, "off": same(h, true), "heard": " ".join(h)}
    mine = [q["text"], *same_sound.get(q["text"], [])]; other = [n for n, _ in N[q["text"]]]
    for k, a in (("one", (w, mine + other, "")), ("ctx", (full, mine + other, "The word is"))):
        s = wh.known(*a); me = math.log(sum(math.exp(v) for v in s[: len(mine)])); out[k].update(wh=round(me, 3), whgap=round(me - max(s[len(mine):]), 2) if other else None)
    return out
t0 = time.time(); res = []
for q in json.load(open(f"{C}/try.json"))[at - 1 :: of]:
    how = {"one_": ("", "", None), "one.": ("", ".", None), **{k: (v, ".", None) for k, v in LEAD.items()}, "two,": (q["ipa"] + ", ", ".", None), "two.": (q["ipa"] + ". ", ".", None), "is,50": (LEAD["is,"], ".", 50), "is,100": (LEAD["is,"], ".", 100)}
    if q.get("old"): res.append({"text": q["text"], "how": "old", **judge(f"{ROOT}/public/audio/{q['old']}.mp3", q)})
    for n, (k, (lead, end, row)) in enumerate(how.items()):
        f = f"out/{q['id']}-{n}.mp3"; x, info = say(lead, q["ipa"], end, row); save(x, f); res.append({"text": q["text"], "how": k, "cut": info, "file": f, **judge(f, q)})
    print(q["text"], round(time.time() - t0), "秒", flush=True)
json.dump(res, open(f"out/try-{at}.json", "w"), ensure_ascii=False)
