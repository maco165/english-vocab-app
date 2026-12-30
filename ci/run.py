# 音声を作り、聞かせて確かめ、合わないものは別の行で作り直す。使い方: make.py <担当> <いくつに分けるか> (PILOT=15 なら 15 分の 1 だけ)
import importlib.util, json, math, os, re, shutil, subprocess, sys, time
import numpy as np
C = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(C); M = os.environ["MODELS"]; sys.path.insert(0, C)
from judge import Phones, Whisper, best, same, ways; from hear_text import far, plain
at, of, skip = int(sys.argv[1]), int(sys.argv[2]), int(os.environ.get("PILOT") or 1)
s = importlib.util.spec_from_file_location("ma", f"{ROOT}/scripts/make-audio.py"); ma = importlib.util.module_from_spec(s); s.loader.exec_module(ma)
LIST = os.environ.get("LIST", "all.json"); FIX = LIST != "all.json"; A = json.load(open(f"{C}/{LIST}")); N = json.load(open(f"{C}/near.json"))["near"]; SAME = json.load(open(f"{C}/same.json")); TRY = {x["text"] for x in json.load(open(f"{C}/try.json"))} if skip > 1 else set()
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
SAME.update({k: [*SAME.get(k, []), *v] for k, v in A.get("same", {}).items()}); ACCEPT = A.get("accept", {})
def spell(t): return list(dict.fromkeys([t, *SAME.get(t, []), t.replace("-", " "), t.replace("-", "")]))
def hear_word(w, text, sounds):  # 単語 1 つを 2 人の聞き手に聞かせ、別の語に聞こえないかを見る
    near = N.get(text, []); r = {"sec": round(len(w) / 16000, 2), "loud": loud(w), **phones(w, sounds, [p for _, p in near])}
    me = spell(text); near = [x for x in near if not any(m.lower().startswith(x[0].lower()) for m in me)]; s = small.known(np.concatenate([HEAD, w]), me + [n for n, _ in near], "The word is"); p = math.log(sum(math.exp(v) for v in s[: len(me)])); r.update(wh=round(p, 2), whgap=round(p - max(s[len(me):]), 2) if near else None)
    r["pts"] = round(max(r["ctc"], -6) + 0.3 * min(r["gap"] if r["gap"] is not None else 3, 3) + 0.3 * min(r["whgap"] if near else 3, 3) + 0.3 * max(p, -12) - 0.3 * r["off"], 2)
    # 別の語に聞こえないこと。そのうえで、音の並び・違いの数・語の確からしさの 3 つのうち 2 つがそろうこと
    r["ok"] = (r["gap"] is None or r["gap"] > 0.5) and (r["whgap"] is None or r["whgap"] > 0.5) and (r["ctc"] > -1.0) + (r["off"] <= 1) + (p > -3) >= 2 and r["loud"] > -16.5; return r
def word(k, voice, text, sounds, take):
    f = f"tmp/{k}.mp3"; ma.make(model, voice, sounds, take, f); return {"take": take, **hear_word(wave(f), text, sounds)}
def text_(k, voice, text, sounds, take):
    f = f"tmp/{k}.mp3"; ma.make(model, voice, sounds, take, f); w = wave(f); r = {"take": take, "sec": round(len(w) / 16000, 2), "loud": loud(w), **phones(w, sounds)}; alone = sounds[-1] not in ".?!”"; d = 99
    for name, m in (("base", base), ("small", small)):  # 短い言い方は「The word is」の後ろに入れて聞かせ、その部分を外して比べる
        said = m.write(np.concatenate([HEAD, w])) if alone else m.write(w)
        if alone: said = re.sub(r"^\W*the word is\W*", "", said, flags=re.I)
        e = min([far(read, text, sounds, said)] + [0 for a in ACCEPT.get(text, []) if plain(a) == plain(said)]); r[name] = said
        if e < d: d = e
        if d == 0: break
    r.update(far=d, pts=round(-d + max(r["ctc"], -6) - 0.05 * r["off"], 2), ok=d == 0 and r["ctc"] > -1.2); return r
t0 = time.time(); log = []
def done(kind, n, of): print(kind, n, "/", of, round(time.time() - t0), "秒 作り直し", sum(len(x["tried"]) > 1 for x in log), "残り", sum(not x["ok"] for x in log), flush=True); json.dump(log, open(f"out/log-{at}.json", "w"), ensure_ascii=False)
ROWS = tuple(A.get("rows", (100, 50, 150, 75, 25, 40, 60, 90, 125, 200, 250)))
WORD = (None, 100, 50, 150, "next", "alone", "next 100", "alone 50", "alone 100") if not FIX else tuple(t for w in A.get("leads", ["", "next", "alone"]) for t in (w or None, *((f"{w} {r}" if w else r) for r in ROWS)))
TEXT = (None, 50, 100, 150, 75) if not FIX else (None, *ROWS, 30, 300)
for kind, items, how, takes in (("word", words, word, WORD), ("text", texts, text_, TEXT)):
    for n, (k, voice, text, sounds, *_) in enumerate(items, 1):
        tried, top = [], None
        for take in takes:
            try: r = how(k, voice, text, sounds, take)
            except Exception as e: print("失敗", text, take, repr(e)[:300], flush=True); continue
            tried.append(r)
            if "leads" in A: os.makedirs("out/all", exist_ok=True); shutil.copyfile(f"tmp/{k}.mp3", f"out/all/{text}-{take}.mp3")
            if top is None or (r["ok"], r["pts"]) > (top["ok"], top["pts"]): top = r; shutil.move(f"tmp/{k}.mp3", f"out/audio/{k}.mp3")
            if r["ok"] and (not FIX or take is None): break  # 残ったものは、全部の作り方を試して一番よいものを選ぶ
        log.append({"kind": kind, "key": k, "text": text, "sounds": sounds, "take": top and top["take"], "ok": bool(top and top["ok"]), "tried": tried})
        if n % 20 == 0 or n == len(items): done(kind, n, len(items))
done("全部", len(log), len(log))

# すでに公開している音声の点検。作り直さず、報告だけに使う
old = [] if FIX else [q for n, q in enumerate(json.load(open(f"{C}/old.json"))[at - 1 :: of]) if n % skip == 0]; P = json.load(open(f"{C}/near.json"))["ipa"]
for n, (k, voice, text) in enumerate(old, 1):
    try:
        w = wave(f"{ROOT}/public/audio/{k}.mp3"); r = {"kind": "old", "key": k, "voice": voice, "text": text, "loud": loud(w)}
        if " " in text:
            for name, m in (("base", base), ("small", small)):
                r[name] = m.write(w); r["far"] = min(r.get("far", 99), far(read, text, read(text), r[name]))
                if r["far"] == 0: break
            if voice[0] == "a": r.update(phones(w, read(text)))
        elif voice[0] == "a" and text in P: r["now"] = hear_word(w, text, P[text]); r["new"] = word(k, voice, text, P[text], None); os.makedirs("out/drill", exist_ok=True); shutil.move(f"tmp/{k}.mp3", f"out/drill/{k}.mp3")
        log.append({"tried": [], "ok": True, **r})
    except Exception as e: print("失敗", text, repr(e)[:300], flush=True)
done("公開中", len(old), len(old))
