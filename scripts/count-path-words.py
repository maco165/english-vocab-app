# 技術の文書・ログ・会話に、収録語がどれだけ出るかを数える。data/path_words.csv の語と、src/data/paths.js の数字の元。
# 使い方: python3 scripts/count-path-words.py <下のリポジトリを置いたフォルダー>
#   k8s    https://github.com/kubernetes/website (8aa6b01) の content/en/docs/{concepts,tasks}
#   mdn    https://github.com/mdn/content (bf3ae29) の files/en-us/{web/http,learn_web_development}
#   git    https://github.com/git/git (dec13ab) の Documentation
#   loghub https://github.com/logpai/loghub (dd61d09) の *_templates.csv
#   gum    https://github.com/UniversalDependencies/UD_English-GUM (8e16838) の会話 (conversation)
# 語の選び方: 3 種類の文書すべてに出る語を、出る割合の平均が多い順に 200 語。これに、2 種類以上のログに出る語を足した。
# そこから、収録した意味が技術での使い方と結びつかない語 (sock、comma など) を、人が見て外した
import collections, csv, glob, os, re, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = lambda name: list(csv.DictReader(open(f"{HERE}/data/{name}.csv", encoding="utf-8-sig")))
os.chdir(sys.argv[1])
pos = {}
for r in rows("senses"):
    pos.setdefault(r["word_id"], r["pos"])
form = {}  # 変化した形 → 単語の id
for r in rows("words"):
    i, w = r["id"], r["word"].lower()
    s = {w + "s"}
    if pos[i] == "verb":
        s |= {w + "ed", w + "ing", w + "es", w + "d", w[:-1] + "ing" if w.endswith("e") else w}
        if re.search(r"[aeiou][bdgmnprt]$", w):
            s |= {w + w[-1] + "ed", w + w[-1] + "ing"}
    if re.search(r"[^aeiou]y$", w):
        s |= {w[:-1] + "ies", w[:-1] + "ied"}
    for x in s:
        form.setdefault(x, i)
for r in rows("words"):
    form[r["word"].lower()] = r["id"]

def clean(t):
    t = re.sub(r"(?s)^---.*?\n---", "", t)
    t = re.sub(r"(?s)```.*?```|~~~.*?~~~|\{\{.*?\}\}|<!--.*?-->", " ", t)
    return re.sub(r"`[^`]*`|<[^>]+>|\]\([^)]*\)|https?://\S+", " ", t)

def docs(*patterns):
    return " ".join(clean(open(f, errors="ignore").read()) for p in patterns for f in glob.glob(p, recursive=True))

logs = [r["EventTemplate"] for f in glob.glob("loghub/*/*templates.csv") for r in csv.DictReader(open(f, errors="ignore"))]
text = {
    "k8s": docs("k8s/content/en/docs/**/*.md"),
    "mdn": docs("mdn/files/en-us/**/*.md"),
    "git": docs("git/Documentation/*.adoc", "git/Documentation/*.txt"),
    "log": "\n".join(re.sub(r"\S*[_/.:=]\S*[a-zA-Z0-9]|<\*>", " ", t) for t in logs),
}
chosen = {r["word_id"] for r in rows("path_words")}

def show(name, ids):
    print(f"{name:8}{len(ids):8} 語のうち {100 * sum(i in chosen for i in ids) / len(ids):.1f}% が選んだ {len(chosen)} 語")

for name, t in text.items():
    show(name, [form.get(x) for x in re.findall(r"[a-z]+(?:'[a-z]+)?", t.lower())])
talk, genre = [], None
for f in glob.glob("gum/*.conllu"):
    for line in open(f, encoding="utf-8"):
        m = re.match(r"# newdoc id = GUM_([a-z]+)_", line)
        genre = m[1] if m else genre
        p = line.split("\t")
        if genre == "conversation" and len(p) > 5 and p[0].isdigit() and p[3] not in ("PUNCT", "SYM", "X"):
            talk.append(form.get(p[2].lower()))
show("会話", talk)
long = [t for t in logs if len(re.findall(r"\b[a-z]{2,}\b", t.replace("<*>", ""))) >= 3]
be = sum(bool(re.search(r"\b(is|are|was|were|be|been)\b", t)) for t in long)
print(f"3 語以上のログの型 {len(long)} 件のうち、be があるのは {100 * be / len(long):.1f}%")
