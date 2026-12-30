// 文法のゴール。学習指導要領の段階ごとに、例文を 3 つとも並べられた項目を「できた」と数える

// exam は、英検の公式の「推奨目安」での学校段階 (https://www.eiken.or.jp/eiken/exam/about/)
export const GOALS = [
  { key: "elementary", label: "小学校", stages: ["elementary"], exam: null },
  { key: "junior", label: "中学校まで", stages: ["elementary", "junior"], exam: "英検3級の目安" },
  { key: "high", label: "高校まで", stages: ["elementary", "junior", "high"], exam: "英検2級の目安" },
];

// 設定の「目標の試験・学校」から、最初に見せるゴールを決める
export const goalFor = (exam) => (["eiken-3", "junior"].includes(exam) ? "junior" : "high");

export const isDone = (item, done) => (done[item.id]?.length ?? 0) >= item.examples.length;

// 学ぶ理由のゴール。先にやる文法を並べた順に
export const pathGoal = (path) =>
  path?.grammar.length > 0 ? { key: "path", label: "あなたの目的", ids: path.grammar, exam: path.label } : null;

export function progress(grammar, done, goal) {
  const items = goal.ids ? goal.ids.map((id) => grammar.find((g) => g.id === id)) : grammar.filter((g) => goal.stages.includes(g.stage));
  const left = items.filter((g) => !isDone(g, done));
  // 次にやる項目は、易しい段階から。途中のものがあれば先に
  const started = left.filter((g) => done[g.id]?.length > 0);
  const byStage = (list) => goal.ids ? (list[0] ?? null) : goal.stages.map((s) => list.find((g) => g.stage === s)).find(Boolean) ?? null;
  return { total: items.length, count: items.length - left.length, next: byStage(started) ?? byStage(left) };
}

// 例文を並べ替えの問題にする。「I stopped to smoke. (吸うために立ち止まった)」のような例文は、かっこの中を日本語にする
export function orderTask({ en, ja, also }) {
  const m = /^(.*?)\s*\(([^)]*)\)$/.exec(en);
  const sentence = m ? m[1] : en;
  return { ja: m ? m[2] : ja, words: sentence.split(" "), answers: [sentence, also].filter(Boolean) };
}

export const isRightOrder = (task, words) => task.answers.includes(words.join(" "));

// 空所を埋めた文と、間違いを直した文。画面の「聞く」と、音声を作る一覧 (scripts/audio-list.mjs) が使う
export const filled = (task) => task.en.replace("___", task.choices[task.answer]);
export const fixed = (task) => task.parts.map((p, i) => (i === task.bad ? task.right : p)).filter(Boolean).join(" ");
