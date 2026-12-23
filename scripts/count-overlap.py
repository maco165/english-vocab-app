# 学校・TOEIC・学術の語彙リストの重なりと、文法 58 項目が実際の英文に出る割合を数える。
# src/data/usage.js と src/data/overlap.js の数字の元
# 使い方: python3 scripts/count-overlap.py <GUM のフォルダー> <リストのフォルダー (assign-lists.mjs が取ったもの)>
#   GUM: https://github.com/UniversalDependencies/UD_English-GUM (8e16838)。会話 2,016 文、ニュース 765 文
# 文法は、語の形と係り受けの注釈から機械で見分けた目安。見分けにくい項目 (SKIP) は数えない
# fmt: off
import collections as C, csv, glob, os, re, sys

GENRES = ["conversation", "vlog", "news", "academic"]
SKIP = {16, 39, 47, 51, 53, 56}  # 不定詞か動名詞か、可算か、句動詞の応用、間接疑問、感嘆文、what

S = []
for f in sorted(glob.glob(f"{sys.argv[1]}/*.conllu")):
    gen, rows, meta = None, [], {}
    for l in open(f, encoding="utf-8"):
        l = l.rstrip("\n")
        m = re.match(r"# newdoc id = GUM_([a-z]+)_", l)
        if m: gen = m[1]
        if l.startswith("#"):
            if l.startswith("# text ="): meta["text"] = l[9:]
            continue
        if not l:
            if rows: S.append((gen, rows, meta.get("text", "")))
            rows, meta = [], {}
            continue
        p = l.split("\t")
        if p[0].isdigit(): rows.append(dict(i=int(p[0]), w=p[1].lower(), lem=p[2].lower(), u=p[3], x=p[4], f=p[5], h=int(p[6]), d=p[7]))

def grammar_of(rows, text):
    R=set();by={r['i']:r for r in rows};ch=C.defaultdict(list)
    for r in rows:ch[r['h']].append(r)
    dep=lambda r:r['d'].split(':')[0]
    for r in rows:
        k=ch[r['i']];d=r['d'];b=dep(r);kd={c['d'] for c in k};aux=[c for c in k if c['d']=='aux'];auxl=[c['lem'] for c in aux];pas=any(c['d'] in('aux:pass',) for c in k);have=any(c['lem']=='have' for c in aux);had=any(c['w'] in('had',"'d") and c['lem']=='have' for c in aux);be=any(c['lem']=='be' and c['d']=='aux' for c in aux);mod=[c for c in aux if c['x']=='MD']
        subj=any(c['d'].startswith(('nsubj','csubj')) for c in k);obj=any(c['d']=='obj' for c in k);io=any(c['d']=='iobj' for c in k);cop=any(c['d']=='cop' for c in k)
        if cop:R.add(31)
        if r['u']=='VERB':
            if io:R.add(33)
            elif obj:R.add(32)
            elif subj and not any(dep(c) in('xcomp','ccomp') for c in k):R.add(30)
            if obj and any(dep(c)=='xcomp' and c['u'] in('ADJ','NOUN') for c in k):R.add(34)
            if r['x'] in('VBP','VBZ') :R.add(1)
            if r['x']=='VBD':R.add(3)
            if r['x']=='VBG' and be and not have:
                R.add(4 if any(c['w'] in('was','were') for c in aux) else 2)
            if have and r['x']=='VBN' and not mod:R.add(7 if had else 5)
            if have and r['x']=='VBG':R.add(57 if had else 6)
            if have and mod:R.add(58)
            if pas:R.add(13)
            if any(c['d']=='compound:prt' for c in k):R.add(46)
            if r['lem'] in('make','let','have') and any(dep(c)in('xcomp','ccomp') and c['x']=='VB' and not any(g['w']=='to' for g in ch[c['i']]) for c in k) and (obj or r['lem']!='have'):R.add(49)
            if r['lem'] in('see','hear','feel','watch','notice') and obj and any(dep(c) in('xcomp','ccomp','advcl') and c['x'] in('VB','VBG') for c in k):R.add(50)
            if r['lem'] in('tell','want','ask','allow','help','need','like','expect','teach','invite','encourage') and obj and any(d2['d']=='xcomp' and any(g['w']=='to' for g in ch[d2['i']]) for d2 in k):R.add(55)
            if r['x']=='VB' and b in('root','conj','parataxis') and not subj and not aux and not any(c['w']=='to' for c in k):R.add(52)
            if any(c['w']=='to' and c['x']=='TO' for c in k):R.add(14)
            if r['lem']=='go' and be and r['x']=='VBG' and any(dep(c)=='xcomp' for c in k):R.add(8)
            if r['lem']=='wish' and any(dep(c)=='ccomp' for c in k) or re.search(r'\bif only\b',text.lower()):R.add(24)
            if r['x']=='VBG' and b in('csubj','ccomp','xcomp','advcl','nsubj','obj') and not be:
                R.add(15) if b!='advcl' or any(c['d']=='mark' for c in k) else R.add(37)
            if r['x']=='VBN' and b=='advcl' and not pas and not have and not any(c['d']=='mark' for c in k):R.add(37)
            if b=='acl' and r['x']=='VBG':R.add(35)
            if b=='acl' and r['x']=='VBN':R.add(36)
            if b=='amod' and r['x']=='VBG':R.add(35)
            if b=='amod' and r['x']=='VBN':R.add(36)
        for m in mod:
            w=m['lem']
            if w in('will','wo',"'ll") :R.add(8)
            if w in('can','could'):R.add(9)
            if w=='must':R.add(10)
            if w in('should','ought'):R.add(11)
            if w in('may','might'):R.add(12)
        if r['lem']=='have' and r['u']=='VERB' and any(dep(c)=='xcomp' and any(g['w']=='to' for g in ch[c['i']]) for c in k):R.add(10)
        if d=='acl:relcl':
            rel=[c for c in rows if 'PronType=Rel' in c['f'] and abs(c['i']-r['i'])<12]
            if any(c['w'] in('where','when','why') for c in rel):R.add(18)
            elif any(c['w']=='what' for c in rel):R.add(56)
            else:R.add(17)
        if r['w']=='what' and 'PronType=Rel' in r['f']:R.add(56)
        if r['x'] in('JJR','RBR'):R.add(19)
        if r['x'] in('JJS','RBS'):R.add(20)
        if r['w']=='as' and r['d']=='advmod' and any(c['w']=='as' and c['i']>r['i'] for c in rows):R.add(21)
        if d=='cc' and r['w'] in('and','but','or','so'):R.add(25)
        if d=='mark' and r['w'] in('because','although','though','if','when','while','since','until','before','after','unless',"'cause",'cause'):R.add(26)
        if d=='advmod' and r['w']=='when' and by.get(r['h'],{}).get('d','').startswith('advcl'):R.add(26)
        if r['w'] in('a','an','the') and r['u']=='DET':R.add(38)
        if d=='case' and r['u']=='ADP':
            n=by.get(r['h'],{});tm=n.get('lem','') in set('day week month year morning evening afternoon night monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december summer winter spring fall century moment time end beginning weekend today'.split()) or n.get('u')=='NUM'
            if r['w'] in('at','on','in'):R.add(27 if tm else 28)
            else:R.add(29)
        if r['w'] in('it','one','ones') and r['u'] in('PRON','NOUN') or (r['w']=='that' and r['x']=='DT' and r['u']=='PRON'):R.add(40)
        if r['w']=='there' and r['d']=='expl':R.add(48)
        if r['w']=='it' and r['d'].startswith('expl') and any(c['d'].startswith('csubj') and any(g['w']=='to' for g in ch[c['i']]) for c in ch[r['h']]):R.add(54)
        if dep(r)=='ccomp' and any('PronType=Int' in c['f'] for c in ch[r['i']]) :R.add(51)
        if r['lem'] in('say','tell','ask') and r['x'] in('VBD','VBN') and any(c['d']=='ccomp' for c in k) and '"' not in text and '“' not in text:R.add(43)
    if text.rstrip().endswith('?'):R.add(41)
    if re.search(r"(n't (i|you|he|she|it|we|they)|\b(is|are|do|does|did|was|were|can|will|have|has) (i|you|he|she|it|we|they))\s*\?$",text.lower()) and ',' in text:R.add(42)
    if re.match(r'(what an? |how \w+[!]|how \w+ (it|you|he|she|this|that)\b.*!)',text.lower()) and text.endswith('!'):R.add(53)
    if re.match(r"it('s| is| was) .{2,60}\b(that|who)\b",text.lower()) and any(r['d']=='acl:relcl' for r in rows) and rows[0]['d'].startswith(('expl','nsubj')) and any(r['d']=='cop' for r in rows[:3]) and any(r['w']=='it' and r['d']=='expl' for r in rows):R.add(44)
    if re.match(r"(never|rarely|seldom|hardly|not only|only then|nor|neither|little) (have|has|had|do|does|did|is|are|was|were|can|could|will|would)\b",text.lower()):R.add(45)
    if 26 in R or 'if' in {r['w'] for r in rows}:
        ifs=[r for r in rows if r['w']=='if' and r['d']=='mark']
        for r in ifs:
            v=by.get(r['h']);m=by.get(v['h']) if v else None
            if v and (v['x']=='VBD' or any(c['w'] in('were','was','did') for c in ch[v['i']])) and m and any(c['w'] in('would',"'d",'could','might') for c in ch[m['i']]):R.add(22)
            if v and any(c['w'] in('had',"'d") for c in ch[v['i']]) and v['x']=='VBN' and m and any(c['w'] in('would','could',"'d") for c in ch[m['i']]):R.add(23)
    if any(r['u']=='NOUN' for r in rows):R.add(39)
    return R

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
stage = {int(r["id"]): r["stage"] for r in csv.DictReader(open(f"{root}/data/grammar.csv", encoding="utf-8-sig"))}
# 冠詞と可算名詞は、指導要領に項目として書かれていないが、名詞を習うときに必ず出るので中学までに入れる
JUNIOR = {i for i, s in stage.items() if s in ("elementary", "junior")} | {38, 39}
HIGH = JUNIOR | {i for i, s in stage.items() if s == "high"}
use, total = C.defaultdict(C.Counter), C.Counter()
for gen, rows, text in S:
    if gen not in GENRES or not any(r["u"] not in ("PUNCT", "SYM") for r in rows): continue
    found = grammar_of(rows, text) - SKIP
    total[gen] += 1
    for i in found: use[i][gen] += 1
    use["verbless"][gen] += not any(r["u"] in ("VERB", "AUX") for r in rows)
    use["junior"][gen] += found <= JUNIOR
    use["high"][gen] += found <= HIGH
row = lambda key: [round(100 * use[key][g] / total[g], 1) for g in GENRES]
print("// 100 文のうち、その文法が使われている文の数 [会話, 動画の語り, ニュース, 論文]。null は、機械で見分けにくい項目")
print("// scripts/count-overlap.py で数えた目安")
print("export const USAGE = {")
for i in sorted(stage): print(f"  {i}: {'null' if i in SKIP else row(i)},")
print("};")
for key in ("verbless", "junior", "high"): print("//", key, row(key))

def table(name): return list(csv.reader(open(f"{sys.argv[2]}/{name}", encoding="utf-8-sig", errors="ignore").read().splitlines()))
form = {}
for k in ("NGSL", "TSL", "NAWL"):
    form[k] = {x.strip().lower() for r in table(f"{k}_12_lemmatized_for_research.csv") for x in r if x.strip()}
    form[k + " heads"] = {r[0].strip().lower() for r in table(f"{k}_12_stats.csv") if r and re.fullmatch(r"[A-Za-z' .-]+", r[0].strip())} - {"lemma"}
SMALL = {"n't", "'s", "'re", "'m", "'ll", "'ve", "'d"}
school = {h.strip() for r in csv.DictReader(open(f"{sys.argv[2]}/cefrj-vocabulary-profile-1.5.csv", encoding="utf-8-sig")) if r["CEFR"] != "B2" for h in r["headword"].lower().split("/")}

def region(*ws):
    base = any(w in form["NGSL"] or w in SMALL for w in ws)
    s = any(w in school or w in SMALL or w in ("be", "have", "do", "not") for w in ws)
    t = base or any(w in form["TSL"] for w in ws)
    a = base or any(w in form["NAWL"] for w in ws)
    return ("S" if s else "") + ("T" if t else "") + ("A" if a else "") or "none"

print("// 語数", dict(C.Counter(region(w) for w in school | form["NGSL heads"] | form["TSL heads"] | form["NAWL heads"])))
for g in GENRES:
    c = C.Counter()
    for gen, rows, _ in S:
        if gen == g:
            for r in rows:
                if r["u"] not in ("PUNCT", "SYM", "X", "NUM"): c["name" if r["u"] in ("PROPN", "INTJ") else region(r["w"], r["lem"])] += 1
    print("//", g, {k: round(100 * n / c.total(), 1) for k, n in c.most_common()})
