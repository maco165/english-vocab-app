# 文の聞き取りを、元の文と比べる。どちらも同じ道具で発音記号に直してから比べるので、数字の書き方 (3 と three) や、同じ音の語 (there と their) では外れない
import re
from judge import units
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
plain = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower().replace("’", "'").replace("'", "")).split()
LIKE = str.maketrans({"ᵻ": "ə", "ɪ": "ə", "ʌ": "ə", "ɐ": "ə", "ᵊ": "ə", "T": "t", "ɾ": "t", "ʔ": "t"})  # 弱く読むと区別の無くなる音
def far(read, text, sounds, said):  # 0 なら、元の文のとおりに聞こえた
    if plain(text) == plain(said): return 0
    if not said.strip(): return 99
    try: return dist(units(sounds.translate(LIKE)), units(read(said).translate(LIKE)))
    except Exception: return 99  # 記号だけの書き起こしなど
