# 段階ごとの語を覚えると、実際の英文の何割が分かるかを数える。src/data/coverage.js の数字の元。
# 使い方: python3 scripts/count-coverage.py <cefrj-vocabulary-profile-1.5.csv> <GUM のフォルダー>
#   CEFR-J Wordlist 1.5: https://github.com/openlanguageprofiles/olp-en-cefrj
#   GUM: https://github.com/UniversalDependencies/UD_English-GUM (8e16838)
# 数字・記号は除く。人名などの固有名詞と、oh などの間投詞は「分かる」に入れる (論文の数え方に合わせた)。
# 見出し語が合えば分かるとみなすので、知らない意味で使われた語も「分かる」に入る
import collections, csv, glob, re, sys

LEVELS = ["A1", "A2", "B1", "B2"]
level = {}
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8-sig")):
    for h in r["headword"].lower().split("/"):
        h = h.strip()
        if h not in level or LEVELS.index(r["CEFR"]) < LEVELS.index(level[h]):
            level[h] = r["CEFR"]
level |= dict.fromkeys(["n't", "'s", "'re", "'m", "'ll", "'ve", "'d", "not", "be", "have", "do"], "A1")
size = collections.Counter(level.values())
count = collections.defaultdict(collections.Counter)
for f in sorted(glob.glob(f"{sys.argv[2]}/*.conllu")):
    genre = None
    for line in open(f, encoding="utf-8"):
        m = re.match(r"# newdoc id = GUM_([a-z]+)_", line)
        genre = m[1] if m else genre
        p = line.split("\t")
        if len(p) > 5 and p[0].isdigit() and p[3] not in ("PUNCT", "SYM", "X", "NUM"):
            free = p[3] in ("PROPN", "INTJ")
            count[genre]["free" if free else level.get(p[2].lower()) or level.get(p[1].lower()) or "none"] += 1
total = 0
for lv in LEVELS:
    total += size[lv]
    print(lv, "まで", total, "語")
for genre in ["conversation", "vlog", "voyage", "news", "academic"]:
    c = count[genre]
    known, out = c["free"], []
    for lv in LEVELS:
        known += c[lv]
        out.append(f"{lv} {100 * known / c.total():.1f}%")
    print(genre, c.total(), "語", " ".join(out))
