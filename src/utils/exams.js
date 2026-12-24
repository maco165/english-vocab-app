// 試験と学校段階の目安。実施団体の公表した出題語ではなく、公開の語彙リストから推したもの
// (出典は data/LICENSE-lists.md)。

const EIKEN = { A1: "3級", A2: "準2級", B1: "2級", B2: "準1級", C1: "1級", C2: "1級" };
export const eikenGrade = (word) => EIKEN[word.cefr] ?? null;

const grade = (label, levels) => ({
  label: `英検${label}`,
  match: (w) => levels.at(-1).includes(w.cefr),
  learn: (w) => levels.flat().includes(w.cefr),
});
const L = [["A1"], ["A2"], ["B1"], ["B2"], ["C1", "C2"]];

// 学校・TOEIC・TOEFL のどの目標にも入る語。読み物の /overlap/ で「先に真ん中」とすすめている所
const isCore = (w) => ["high", "toeic", "toefl"].every((key) => EXAMS[key].learn(w));

// match: 単語一覧で絞る条件 / learn: 目標にしたとき、新しい単語として出す条件 (下の級も含む) / note: 選んだときに添える説明
export const EXAMS = {
  core: { label: "共通の土台", match: isCore, learn: isCore, note: "学校・TOEIC・TOEFL のどれにも入る語だけです。I や the のように文法で学ぶ語と合わせると、会話に出てくる語の約 86% に当たります。" },
  "eiken-3": grade("3級", L.slice(0, 1)),
  "eiken-p2": grade("準2級", L.slice(0, 2)),
  "eiken-2": grade("2級", L.slice(0, 3)),
  "eiken-p1": grade("準1級", L.slice(0, 4)),
  "eiken-1": grade("1級", L),
  toeic: { label: "TOEIC", match: (w) => w.toeic, learn: (w) => w.toeic || w.basic },
  toefl: { label: "TOEFL（学術語）", match: (w) => w.toefl, learn: (w) => w.toefl || w.basic },
  tech: {
    label: "技術文書とログ",
    match: (w) => w.tech !== null,
    learn: (w) => w.tech !== null,
    note: "Kubernetes・MDN・Git の文書と、公開のログ集によく出る語です。技術での意味が違う語には、その意味を添えています。",
  },
  junior: { label: "中学校まで", match: (w) => ["A1", "A2"].includes(w.cefr), learn: (w) => ["A1", "A2"].includes(w.cefr) },
  high: { label: "高校", match: (w) => w.cefr === "B1", learn: (w) => ["A1", "A2", "B1"].includes(w.cefr) },
};

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", null];

// 新しい単語をどの段階から始めるか (設定の start)
export const STARTS = { A1: "最初から", A2: "中学校の途中から", B1: "高校から", B2: "大学・仕事の語から" };

// 新しい単語を出す順。易しいレベルから、よく使う語の順に (order は scripts/build-data.mjs が決める)。start より易しい語は、知っているものとして最後に回す
export function learningOrder(words, exam, start = "A1") {
  const from = LEVELS.indexOf(start);
  const place = (w) => {
    const level = LEVELS.indexOf(w.cefr);
    return level < from ? level + LEVELS.length : level;
  };
  return words
    .filter((w) => !EXAMS[exam] || EXAMS[exam].learn(w))
    .sort(
      (a, b) =>
        place(a) - place(b) || a.order - b.order
    );
}

export const POS_LABEL = {
  noun: "名詞",
  verb: "動詞",
  adjective: "形容詞",
  adverb: "副詞",
  preposition: "前置詞",
  conjunction: "接続詞",
};

// 単語の画面に出すつながり。似た意味は、違いを添えて「意味の仲間」で見せる
export const LINK_LABEL = {
  antonym: "反対の意味",
  family: "もとが同じ語",
  confusable: "つづりが似た語",
};

export const STAGE_LABEL = {
  elementary: "小学校",
  junior: "中学校",
  high: "高校",
  none: "指導要領に記載なし",
};
