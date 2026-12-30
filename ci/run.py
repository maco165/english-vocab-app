# 音声を作り、聞かせて確かめ、合わないものは別の行で作り直す。使い方: make.py <担当> <いくつに分けるか> (PILOT=15 なら 15 分の 1 だけ)
import importlib.util, json, math, os, re, shutil, subprocess, sys, time
import numpy as np
C = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(C); M = os.environ["MODELS"]; sys.path.insert(0, C)
from judge import Phones, Whisper, best, same, ways; from hear_text import far, plain
at, of, skip = int(sys.argv[1]), int(sys.argv[2]), int(os.environ.get("PILOT") or 1)
s = importlib.util.spec_from_file_location("ma", f"{ROOT}/scripts/make-audio.py"); ma = importlib.util.module_from_spec(s); s.loader.exec_module(ma)
A = json.load(open(f"{C}/all.json")); N = json.load(open(f"{C}/near.json"))["near"]; SAME = json.load(open(f"{C}/same.json")); TRY = {x["text"] for x in json.load(open(f"{C}/try.json"))} if skip > 1 else set()
mine = lambda x: [q for n, q in enumerate(x[at - 1 :: of]) if n % skip == 0 or q[2] in TRY]
words, texts = mine(A["words"]), mine(A["texts"]); model, G = ma.load(M), ma.readers()["a"]; ph, small, base = Phones(f"{C}/vocab.json"), Whisper("small.en"), Whisper("base.en"); read = lambda t: ma.read_text(G, t)
wave = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout, np.float32)
os.makedirs("out/audio", exist_ok=True); os.makedirs("tmp", exist_ok=True)
# 単語 1 つは聞き手も苦手なので、「The word is,」の後ろに入れて聞かせる
ma.make(model, "af_heart", "ðə wˈɜɹd ɪz, ˈæpᵊl.", None, "tmp/lead.mp3"); L = wave("tmp/lead.mp3")
x, r, t = model.create_timed("ðə wˈɜɹd ɪz, ˈæpᵊl.", voice=model.get_voice_style("af_heart"), speed=0.9, is_phonemes=True, sentence_pause=0, clause_pause=0); HEAD = np.concatenate([L[: int(t[11].start * 16000)], np.zeros(2400, np.float32)])
def loud(w): return round(20 * math.log10(max(float(np.sqrt((w[i : i + 800] ** 2).mean())) for i in range(0, max(1, len(w) - 800), 160)) + 1e-9), 1)
def phones(w, sounds, near=()):  # 音の並びだけを聞く聞き手
    lp = ph.listen(np.concatenate([HEAD, w]))[max(0, (len(HEAD) + 4000) // 320 - 6):]; seq, top = best(ph, lp, sounds); mine = {json.dumps(o) for o in [seq]}
    other = [best(ph, lp, p) for p in near]; other = [v for q, v in other if json.dumps(q) not in mine]; h = ph.heard(lp)
    return {"ctc": round(top / len(seq), 3), "gap": round(top - max(other), 2) if other else None, "off": same(h, seq), "n": len(seq), "heard": " ".join(h)}
def spell(t): return list(dict.fromkeys([t, *SAME.get(t, []), t.replace("-", " "), t.replace("-", "")]))
def word(k, voice, text, sounds, row):
    f = f"tmp/{k}-{row or 0}.mp3"; ma.make(model, voice, sounds, row, f); w = wave(f); near = N.get(text, []); r = {"row": row, "f": f, "sec": round(len(w) / 16000, 2), "loud": loud(w), **phones(w, sounds, [p for _, p in near])}
    me = spell(text); s = small.known(np.concatenate([HEAD, w]), me + [n for n, _ in near], "The word is"); p = math.log(sum(math.exp(v) for v in s[: len(me)])); r.update(wh=round(p, 2), whgap=round(p - max(s[len(me):]), 2) if near else None)
    r["pts"] = round(max(r["ctc"], -6) + 0.3 * min(r["gap"] if near and r["gap"] is not None else 3, 3) + 0.3 * min(r["whgap"] if near else 3, 3) + 0.3 * max(p, -12) - 0.3 * r["off"], 2)
    r["ok"] = r["ctc"] > -1.0 and (r["gap"] is None or r["gap"] > 0.5) and (r["whgap"] is None or r["whgap"] > 0.5) and p > -4 and r["off"] <= 1 and r["loud"] > -16.5
    return r
def text_(k, voice, text, sounds, row):
    f = f"tmp/{k}-{row or 0}.mp3"; ma.make(model, voice, sounds, row, f); w = wave(f); r = {"row": row, "f": f, "sec": round(len(w) / 16000, 2), "loud": loud(w), **phones(w, sounds)}; alone = sounds[-1] not in ".?!”"; d = 99
    for name, m in (("base", base), ("small", small)):  # 短い言い方は「The word is」の後ろに入れて聞かせ、その部分を外して比べる
        said = m.write(np.concatenate([HEAD, w])) if alone else m.write(w)
        if alone: said = re.sub(r"^\W*the word is\W*", "", said, flags=re.I)
        e = far(read, text, sounds, said); r[name] = said
        if e < d: d = e
        if d == 0: break
    r.update(far=d, pts=round(-d + max(r["ctc"], -6) - 0.05 * r["off"], 2), ok=d == 0 and r["ctc"] > -1.2); return r
t0 = time.time(); log = []
for kind, items, how, rows in (("word", words, word, (None, 100, 50, 75, 150)), ("text", texts, text_, (None, 50, 100, 150))):
    for n, (k, voice, text, sounds, *_) in enumerate(items, 1):
        tried = []
        for row in rows:
            tried.append(how(k, voice, text, sounds, row))
            if tried[-1]["ok"]: break
        top = max(tried, key=lambda r: (r["ok"], r["pts"])); shutil.move(top["f"], f"out/audio/{k}.mp3")
        for r in tried:
            if os.path.exists(r["f"]): os.remove(r["f"])
            r.pop("f")
        log.append({"kind": kind, "key": k, "text": text, "sounds": sounds, "row": top["row"], "ok": top["ok"], "tried": tried})
        if n % 20 == 0 or n == len(items): print(kind, n, "/", len(items), round(time.time() - t0), "秒 作り直し", sum(len(x["tried"]) > 1 for x in log), "残り", sum(not x["ok"] for x in log), flush=True); json.dump(log, open(f"out/log-{at}.json", "w"), ensure_ascii=False)
json.dump(log, open(f"out/log-{at}.json", "w"), ensure_ascii=False)
