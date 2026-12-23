// 語源の図で、語をどこで分けるかを決める。細かく分けるほど分かりやすくなるわけではないので、分けるのは 1 回だけにする。
// 1. 中に知っている語が残るなら、そこで分ける (collection = collect + -ion)。使うのは、派生語としてつながっている収録語だけ
// 2. 残らなければ、中学までの語は分けない (station)。それより難しい語は、2 つの部品で綴りの全部が埋まるときだけ分ける (trans- + port)
// 3. どちらでもなければ分けず、もとの意味と、同じ語根の仲間だけを見せる
const EASY = ["A1", "A2"];
const shapes = (part) => part.forms.split(", ").map((f) => f.replace(/-/g, "")).sort((a, b) => b.length - a.length);

// 接尾辞を外した残りの、もとの語の綴りの候補: activity → activ → active、happily → happi → happy、planner → plann → plan
const stems = (s) => [s, `${s}e`, s.replace(/i$/, "y"), s.replace(/([bdglmnprt])\1$/, "$1"), `${s}y`, `${s}le`];

const affix = (id, part, form) => ({ text: part.kind === "prefix" ? `${form}-` : `-${form}`, meaning: part.meaning, part: id });

// 中に残る語と、外した部品。family は、派生語としてつながっている収録語の綴り → 単語
function byWord(text, parts, family, sense = 1) {
  const known = (word) => ({ text: word.english, meaning: word.senses[sense - 1].ja, word: word.id });
  for (const [id, part] of parts) {
    for (const form of shapes(part)) {
      if (part.kind === "suffix" && text.endsWith(form)) {
        const base = stems(text.slice(0, -form.length)).find((s) => s !== text && family.has(s));
        if (base) return [known(family.get(base)), affix(id, part, form)];
      }
      if (part.kind === "prefix" && text.startsWith(form) && family.has(text.slice(form.length))) {
        return [affix(id, part, form), known(family.get(text.slice(form.length)))];
      }
    }
  }
  return null;
}

// 2 つの部品。後ろの語根は、終わりの e などを含めて、綴りの残りを全部見せる (re- + duce)
function byParts(text, [[a, first], [b, second]]) {
  const head = shapes(first).find((f) => text.startsWith(f) && shapes(second).some((g) => text.startsWith(g, f.length) && text.length - f.length - g.length <= 1));
  if (!head || first.kind === "suffix" || second.kind === "prefix") return null;
  const rest = text.slice(head.length);
  const tail = second.kind === "suffix" ? affix(b, second, rest) : { text: rest, meaning: second.meaning, part: b };
  return [first.kind === "prefix" ? affix(a, first, head) : { text: head, meaning: first.meaning, part: a }, tail];
}

// parts は [鍵, 部品] の並び。sense は word_splits.csv の例外 (0 は分けない)
export function splitWord({ english, cefr, note }, parts, family, sense) {
  if (sense === 0 || parts.length === 0) return null;
  const text = english.toLowerCase();
  return byWord(text, parts, family, sense) ?? (parts.length === 2 && !EASY.includes(cefr) && !note.startsWith("もとの形は") ? byParts(text, parts) : null);
}

// 分けた語では、もとの意味が足し算の説明か、もとの形だけなら出さない。図と同じことを 2 度言うだけになる
export const showNote = (note, split) => (split && / \+ |^もとの形は/.test(note) ? null : note);
