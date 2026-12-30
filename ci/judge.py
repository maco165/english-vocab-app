# 音声を聞いて点を付ける。2 人の聞き手: wav2vec2 (音の並びだけを聞く) と whisper (英語として聞く)
import json, math, os, re
import numpy as np, torch
from transformers import Wav2Vec2ForCTC
W2V, REV = "facebook/wav2vec2-lv-60-espeak-cv-ft", "ae45363bf3413b374fecd9dc8bc1df0e24c3b7f4"
TOK = {"A": "eɪ", "I": "aɪ", "W": "aʊ", "Y": "ɔɪ", "O": "oʊ", "ʧ": "tʃ", "ʤ": "dʒ", "T": "ɾ", "i": "iː", "u": "uː", "ɑ": "ɑː", "ɔ": "ɔː", "ᵊ": "ə", "ɐ": "ə"}
def units(sounds):  # Kokoro の記号の並び → wav2vec2 の記号の並び
    s = re.sub(r"[ˈˌ .,?!;:“”-]", "", sounds).replace("ɜɹ", "3").replace("əɹ", "4").replace("ᵊl", "5")
    return [{"3": "ɜː", "4": "ɚ", "5": "əl"}.get(c, TOK.get(c, c)) for c in s]
class Phones:
    def __init__(self, vocab):
        torch.set_num_threads(int(os.environ.get("TH", "2"))); self.m = Wav2Vec2ForCTC.from_pretrained(W2V, revision=REV).eval(); self.v = json.load(open(vocab)); self.r = {i: s for s, i in self.v.items()}
    def listen(self, wave):  # 16 kHz。前後に 0.25 秒の無音を足す
        x = np.concatenate([np.zeros(4000, np.float32), wave, np.zeros(4000, np.float32)]); x = (x - x.mean()) / (x.std() + 1e-7)
        with torch.inference_mode(): return self.m(torch.from_numpy(x)[None]).logits[0].float().log_softmax(-1)
    def heard(self, lp):
        ids = lp.argmax(-1).tolist(); return [self.r[i] for n, i in enumerate(ids) if i != 0 and (n == 0 or ids[n - 1] != i)]
    def score(self, lp, seqs):  # それぞれの並びの、CTC の対数確率 (大きいほど、そう聞こえる)
        t = [torch.tensor([self.v[u] for u in s]) for s in seqs]; n = len(t)
        loss = torch.nn.functional.ctc_loss(lp[:, None].expand(-1, n, -1), torch.cat(t), torch.full((n,), lp.shape[0]), torch.tensor([len(x) for x in t]), blank=0, reduction="none", zero_infinity=True)
        return (-loss).tolist()
def same(a, b):  # 聞こえた並びと正しい並びの違いの数。ゆれる音 (弱い母音・長さ・はじく t) は同じとみなす
    c = {"oɪ": "ɔɪ", "iː": "i", "uː": "u", "ɑː": "a", "ɑ": "a", "ɔː": "a", "ɔ": "a", "ɐ": "ə", "ᵻ": "ə", "ʌ": "ə", "ɪ": "ə", "ɾ": "t", "əl": "l", "ɚ": "ɹ", "ɜː": "ɹ", "ɛɹ": "ɛ", "eə": "ɛ"}
    f = lambda s: [x for u in s for x in ([c.get(u, u)] if u not in ("ɑːɹ", "ɔːɹ", "oːɹ", "ɪɹ", "ʊɹ", "aɪɚ", "iə") else {"ɑːɹ": ["a", "ɹ"], "ɔːɹ": ["a", "ɹ"], "oːɹ": ["a", "ɹ"], "ɪɹ": ["ə", "ɹ"], "ʊɹ": ["ʊ", "ɹ"], "aɪɚ": ["aɪ", "ɹ"], "iə": ["i", "ə"]}[u])]
    a, b = [x for x in f(a) if x != "ə"], [x for x in f(b) if x != "ə"]; d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
class Whisper:
    def __init__(self, name):
        from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer
        self.m = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("TH", "2"))); self.t = Tokenizer(self.m.hf_tokenizer, self.m.model.is_multilingual, task="transcribe", language="en")
    def sure(self, wave, text, size=300):  # 正しい語と聞く確からしさ (対数、語の切れ端の平均)
        f = self.m.feature_extractor(np.concatenate([np.zeros(4800, np.float32), wave, np.zeros(4800, np.float32)]))[:, :size]; f = np.pad(f, ((0, 0), (0, max(0, size - f.shape[1]))))
        r = self.m.model.align(self.m.encode(f), self.t.sot_sequence, [self.t.encode(" " + text[0].upper() + text[1:])], size)[0]; p = r.text_token_probs
        return sum(math.log(max(q, 1e-9)) for q in p) / len(p)
    def write(self, wave): return " ".join(s.text.strip() for s in self.m.transcribe(np.concatenate([np.zeros(4800, np.float32), wave, np.zeros(4800, np.float32)]), beam_size=5, language="en", condition_on_previous_text=False, temperature=0)[0])
    def known(self, wave, texts, lead="", size=3000):  # texts のそれぞれが、音の中の語と合う確からしさ (対数の合計)。lead は、前に入れて聞かせた英文
        f = self.m.feature_extractor(np.concatenate([np.zeros(4800, np.float32), wave, np.zeros(4800, np.float32)]))[:, :size]; f = np.pad(f, ((0, 0), (0, max(0, size - f.shape[1]))))
        e = np.array(self.m.encode(f)); a = self.t.encode(" " + lead) if lead else []; w = [self.t.encode(" " + (x if lead else x[0].upper() + x[1:])) for x in texts]
        import ctranslate2
        r = self.m.model.align(ctranslate2.StorageView.from_array(np.repeat(e, len(w), 0)), self.t.sot_sequence, [a + x for x in w], size)
        return [sum(math.log(max(q, 1e-9)) for q in x.text_token_probs[len(a):]) for x in r]

OPT = {"D": ["d", "ɾ"], "Y": ["ɔɪ", "oɪ"], "Iəɹ": ["aɪɚ", "aɪ ɚ", "aɪ ɹ", "aɪ ə ɹ"], "ɜɹ": ["ɜː", "ɜː ɹ"], "əɹ": ["ɚ", "ɚ ɹ", "ə ɹ"], "ɑɹ": ["ɑːɹ", "ɑː ɹ"], "ɔɹ": ["ɔːɹ", "oːɹ", "ɔː ɹ"], "ɛɹ": ["ɛɹ", "ɛ ɹ"], "æɹ": ["æ ɹ", "ɛɹ", "ɛ ɹ"], "ɪɹ": ["ɪɹ", "iː ɹ", "ɪ ɹ"], "ʊɹ": ["ʊɹ", "ʊ ɹ", "ɔːɹ"], "iɹ": ["iː ɹ", "ɪɹ"],
       "ᵊl": ["əl", "ə l"], "əl": ["əl", "ə l"], "ˈi": ["iː"], "ˌi": ["iː", "i"], "i": ["i", "iː"], "u": ["uː", "u"], "ɔ": ["ɔː", "ɑː", "ɔ"], "ɑ": ["ɑː", "ɔː"], "ˈɪ": ["ɪ"], "ɪ": ["ɪ", "ᵻ", "ə"], "ᵻ": ["ᵻ", "ɪ", "ə"], "ə": ["ə", "ɐ", "ᵻ"], "ᵊ": ["ə", "ɐ"], "ɐ": ["ɐ", "ə"], "T": ["ɾ", "t"], "ʔ": ["t", "ʔ"]}
def ways(sounds):
    s = re.sub(r"[ .,?!;:“”—-]", "", sounds); s = re.sub(r"(?<=[AIWYOiuæɑɔɛɜɪʊʌəɹ])d(?=[əᵊɪiᵻO])", "D", s); out = []  # 母音の間の弱い d は、はじく t と同じ音になる
    for m in re.finditer(r"([ˈˌ]?)(Iəɹ|ɜɹ|əɹ|ɑɹ|ɔɹ|ɛɹ|æɹ|ɪɹ|ʊɹ|iɹ|ᵊl|əl|[^ˈˌ])", s):
        o = OPT.get(m[1] + m[2]) or OPT.get(m[2]) or [TOK.get(m[2], m[2])]; out.append([x.split() for x in o])
    return out
flat = lambda w, c: [u for o, i in zip(w, c) for u in o[i]]
def best(ph, lp, sounds, rounds=2):  # 書き方の候補を 1 か所ずつ替えて、いちばん合う並びとその点 (対数の合計) を返す
    w = ways(sounds); c = [0] * len(w); top = ph.score(lp, [flat(w, c)])[0]
    for _ in range(rounds):
        tries = [[*c[:i], j, *c[i + 1:]] for i, o in enumerate(w) for j in range(len(o)) if j != c[i]]
        if not tries: break
        s = ph.score(lp, [flat(w, t) for t in tries]); gain = {}
        for t, v in zip(tries, s):
            i = next(i for i in range(len(c)) if t[i] != c[i])
            if v > top + 1e-3 and v > gain.get(i, (top, 0))[0]: gain[i] = (v, t[i])
        if not gain: break
        n = list(c)
        for i, (_, j) in gain.items(): n[i] = j
        v = ph.score(lp, [flat(w, n)])[0]
        if v <= max(g[0] for g in gain.values()): i = max(gain, key=lambda i: gain[i][0]); n = list(c); n[i] = gain[i][1]; v = gain[i][0]
        c, top = n, v
    return flat(w, c), top
