# 話し言葉と書き言葉の文の長さと形を、公開コーパス GUM (UD_English-GUM) で数える。src/data/find.js の数字の元。
# 使い方: python3 scripts/count-gum.py <en_gum-ud-train.conllu> <...-dev.conllu> <...-test.conllu>
# 配布元: https://github.com/UniversalDependencies/UD_English-GUM (2026-12-23 に master を取得)
# 語数は記号と間投詞を除く。don't は do と n't の 2 語に数える (コーパスの区切りのまま)
import collections as C
import re
import statistics as st
import sys

G=C.defaultdict(list);D=C.defaultdict(set)
for path in sys.argv[1:]:
    for b in open(path, encoding='utf8').read().strip().split('\n\n'):
        m=re.search(r'# sent_id = GUM_([a-z]+)_([^-]+)',b)
        if not m:continue
        rows=[l.split('\t') for l in b.split('\n') if l and l[0]!='#'];w=[r for r in rows if r[0].isdigit()]
        n=[r for r in w if r[3] not in('PUNCT','SYM') and r[4]!='UH' or r[3]=='SYM']
        byid={r[0]:r for r in w}
        # 名詞の後ろに付く分詞の説明 (taught by ...) と、that/which などの無い関係節 (the dog the cat chased)
        part=any(r[7].split(':')[0]=='acl' and 'relcl' not in r[7] and r[4] in('VBN','VBG') and int(r[0])>int(r[6]) for r in w)
        rel=[r for r in w if r[7]=='acl:relcl' and int(r[0])>int(r[6])]
        def bare(r):
            kids=[x for x in w if x[6]==r[0] or byid.get(x[6],[0]*8)[6]==r[0]]
            return not any('PronType=Rel' in x[5] or (x[1].lower() in('that','which','who','whom','whose','where','when','why') and int(x[0])<int(r[0]) and int(x[0])>int(r[6])) for x in kids)
        G[m[1]].append((len(n),part,any(bare(r) for r in rel),bool(rel)));D[m[1]].add(m[2])
print('genre docs sents mean median %1-4語 %分詞の説明 %隠れたつなぎ %関係節')
for g,v in sorted(G.items(),key=lambda x:st.mean(i[0] for i in x[1])):
    v=[x for x in v if x[0]>0];L=[x[0] for x in v];N=len(v);print(f"{g:13}{len(D[g]):4}{N:6}{st.mean(L):7.1f}{st.median(L):6}{sum(l<5 for l in L)/N*100:7.0f}{sum(x[1] for x in v)/N*100:7.1f}{sum(x[2] for x in v)/N*100:7.1f}{sum(x[3] for x in v)/N*100:7.1f}")
