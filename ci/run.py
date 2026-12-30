# 単語 1 つの作り方を選ぶ実験: 読みの出どころ × 点の有無 × 声の調子の行。使い方: try.py <担当> <いくつに分けるか>
import importlib.util, json, os, subprocess, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from judge import Phones, Whisper, units, same
at, of = int(sys.argv[1]), int(sys.argv[2]); ROOT = os.environ["GITHUB_WORKSPACE"]; M = os.environ["MODELS"]
s = importlib.util.spec_from_file_location("ma", f"{ROOT}/scripts/make-audio.py"); ma = importlib.util.module_from_spec(s); s.loader.exec_module(ma)
from kokoro_onnx import Kokoro
model = Kokoro(f"{M}/kokoro-v1.0.int8.onnx", f"{M}/voices-v1.0.bin"); ph = Phones(f"{ROOT}/ci/vocab.json"); wh = Whisper("small.en")
wave = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout, np.float32)
os.makedirs("out", exist_ok=True); rows = []
def judge(path, r):
    w = wave(path); lp = ph.listen(w); true = units(r["ipa"]); sc = ph.score(lp, [true] + [units(x) for x in r["near"]]); h = ph.heard(lp)
    return {"sec": round(len(w) / 16000, 2), "ctc": round(sc[0] / max(1, len(true)), 3), "gap": round(sc[0] - max(sc[1:]), 2) if len(sc) > 1 else None, "off": same(h, true), "heard": " ".join(h), "sure": round(wh.sure(w, r["text"]), 3)}
t0 = time.time()
for r in json.load(open(f"{ROOT}/ci/try.json"))[at - 1 :: of]:
    if r.get("old"): rows.append({"text": r["text"], "how": "old", **judge(f"{ROOT}/public/audio/{r['old']}.mp3", r)})
    for src in ("ipa", "mis"):
        for dot in ("", "."):
            for row in (None, 25, 50, 100, 150, 200):
                f = f"out/{r['id']}-{src}-{'d' if dot else 'n'}-{row or 0}.mp3"; ma.make(model, "af_heart", r[src] + dot, row, f)
                rows.append({"text": r["text"], "how": f"{src}{dot or '_'}{row or 0}", **judge(f, r)})
    print(r["text"], round(time.time() - t0), "秒", flush=True)
json.dump(rows, open(f"out/try-{at}.json", "w"), ensure_ascii=False)
