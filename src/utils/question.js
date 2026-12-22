// 4 択の選択肢を作る。クイズ・復習・結果画面からの復習で共通に使う。

const POOL = 20; // 誤答の候補の数。少なすぎると、同じ語がいつも誤答に並ぶ
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const glosses = (word) => word.japanese.split("、");

// 誤答にすると正解が 2 つになる語か (類義語、または訳が 1 つでも同じ語)
export function isAmbiguous(word, other) {
  return (
    word.id === other.id ||
    (word.links.synonym ?? []).includes(other.id) ||
    glosses(word).some((g) => glosses(other).includes(g))
  );
}

// 誤答は、正解と同じ品詞でレベルの近い語から選ぶ。品詞だけで答えが絞れないようにするため。
export function makeChoices(word, words) {
  const pos = word.senses[0].pos;
  const level = LEVELS.indexOf(word.cefr);
  const distance = (w) =>
    (w.senses[0].pos === pos ? 0 : 10) +
    (level < 0 || !w.cefr ? 1 : Math.abs(LEVELS.indexOf(w.cefr) - level));
  const near = shuffleArray(
    shuffleArray(words.filter((w) => !isAmbiguous(word, w)))
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, POOL)
  );
  // 誤答どうしも、訳が重ならないように選ぶ
  const wrong = [];
  for (const w of near) {
    if (wrong.length === 3) break;
    if (!wrong.some((x) => isAmbiguous(x, w))) wrong.push(w);
  }
  return shuffleArray([word, ...wrong]);
}

// 例文の中の、その語と同じ形の所を空ける。変化した形しか無ければ null
export function clozeOf(word) {
  const m = new RegExp(`\\b${word.english}\\b`, "i").exec(word.example);
  return m && [word.example.slice(0, m.index), word.example.slice(m.index + m[0].length)];
}
