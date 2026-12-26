import { shuffleArray } from "./shuffle.js";

// 4 択の選択肢を作る。クイズ・復習・結果画面からの復習で共通に使う。

const POOL = 20; // 誤答の候補の数。少なすぎると、同じ語がいつも誤答に並ぶ
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

// 訳と、訳の漢字だけを取り出したもの。「始める」と「始まる」のように漢字が同じ訳は、同じ意味とみなす。
// 「（a lot で）とても」と「とても」も同じ意味なので、かっこの説明は外して比べる。
// 1 問ごとに全部の語と比べるので、1 度作ったら覚えておく
const cache = new WeakMap();
function meanings(word) {
  if (!cache.has(word)) {
    const list = word.senses.flatMap((s) => s.ja.replace(/（[^）]*）/g, "").split("、")).filter(Boolean);
    const kanji = list.map((g) => g.replace(/[^一-龠々]/g, "")).filter(Boolean);
    cache.set(word, new Set([...list, ...kanji.map((k) => `漢字:${k}`)]));
  }
  return cache.get(word);
}

// 誤答にすると正解が 2 つになる語か (類義語、または訳が 1 つでも同じ語)
export function isAmbiguous(word, other) {
  return (
    word.id === other.id ||
    (word.links.synonym ?? []).includes(other.id) ||
    !meanings(word).isDisjointFrom(meanings(other))
  );
}

// 誤答は、正解と同じ品詞でレベルの近い語から選ぶ。品詞だけで答えが絞れないようにするため。
// つづりの似た語をもう覚えていれば (known)、1 つ混ぜる。並べて比べると、違いを覚えやすい
export function makeChoices(word, words, known = new Set()) {
  const pos = word.senses[0].pos;
  const level = LEVELS.indexOf(word.cefr);
  const distance = (w) =>
    (w.senses[0].pos === pos ? 0 : 10) +
    (level < 0 || !w.cefr ? 1 : Math.abs(LEVELS.indexOf(w.cefr) - level));
  const byDistance = Map.groupBy(words.filter((w) => !isAmbiguous(word, w)), distance);
  const near = shuffleArray(
    [...byDistance.keys()]
      .sort((a, b) => a - b)
      .flatMap((d) => shuffleArray(byDistance.get(d)))
      .slice(0, POOL)
  );
  // 誤答どうしも、訳が重ならないように選ぶ
  const alike = words.find((w) => known.has(w.id) && (word.links.confusable ?? []).includes(w.id) && !isAmbiguous(word, w));
  const wrong = alike ? [alike] : [];
  for (const w of near) {
    if (wrong.length === 3) break;
    if (!wrong.some((x) => isAmbiguous(x, w))) wrong.push(w);
  }
  return shuffleArray([word, ...wrong]);
}

// 似た語の中から、意味合いで選ぶ問題。list は、その語が入っている仲間 (src/data/groups.js の groupsOf)。
// 選べる語が 3 つより少ないか、違いがほとんど無い語なら null
export function nuanceOf(word, list = [], known = new Set()) {
  const named = new RegExp(`(?<![a-z])${word.english}(?![a-z])`, "i"); // 「baby のかたい言い方」の infant を baby の問題に出すと、正解が 2 つになる
  for (const { group, member } of list) {
    if (group.kind === "set" || member.note.startsWith("ほぼ同じ")) continue;
    const others = shuffleArray(group.words.filter((m) => m !== member && !named.test(m.note)).map((m) => m.word));
    if (others.length < 2) continue;
    others.sort((a, b) => known.has(b.id) - known.has(a.id));
    // 意味合いに「look at の形」のような使い方が書いてあれば、その語を空欄にする。そのまま出すと、答えになってしまう。
    // lab の「laboratory を短くした」のような別の語は、そのまま出す。頭だけ隠すと、残りの綴りから答えが見える
    const note = member.note.replace(new RegExp(`(?<![a-z])${word.english}(?=(s|d|ed|ing)?(?![a-z]))`, "gi"), "＿＿");
    return { title: group.title, note, choices: shuffleArray([word, ...others.slice(0, 3)]) };
  }
  return null;
}

// 例文の中の、その語と同じ形の所を空ける。変化した形しか無ければ null
export function clozeOf(word) {
  const m = new RegExp(`\\b${word.english}\\b`, "i").exec(word.example);
  return m && [word.example.slice(0, m.index), word.example.slice(m.index + m[0].length)];
}
