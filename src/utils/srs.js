// 覚え具合を、回答の記録 (古い順) から計算する。記録のほかに状態は持たない。

// 正解するたびに次の復習まで空ける日数。最後の間隔のあとも正解したら「覚えた」にする
export const INTERVALS = [1, 3, 7, 14, 30];
const MASTERED = INTERVALS.length + 1;

// 1 日に解く語の上限は、新しい単語の目標の何倍か。1 語は「覚えた」まで 6 回以上答えるので、
// 小さいと復習だけで埋まり、新しい単語が目標どおりに進まない
export const DAY_LIMIT = 8;

// 端末の時刻帯での日付を、日の通し番号にする
export function dayOf(timestamp) {
  const d = new Date(timestamp);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

// 1 語の状態 { stage, due } を、1 回の回答で進める
export function step(state, isCorrect, day) {
  if (!isCorrect) return { stage: 0, due: day };
  // 予定日より前の正解では間隔を延ばさない (同じ日に何度解いても先へ進まない)
  if (state && day < state.due) return state;
  const stage = Math.min((state?.stage ?? 0) + 1, MASTERED);
  return { stage, due: stage === MASTERED ? Infinity : day + INTERVALS[stage - 1] };
}

// 単語の id → { stage, due, firstDay, lastDay }。lastDay は、今日の分か復習で最後に答えた日。
// 自由練習の回答 (free) は、もう始めた語の覚え具合だけを動かし、今日の量には数えない。
// まだ始めていない語は、新しい単語として出るまで予定に入れない
export function cardStates(results) {
  const states = new Map();
  for (const r of results) {
    const before = states.get(r.wordId);
    if (r.free && !before) continue;
    const day = dayOf(r.timestamp);
    const next = step(before, r.isCorrect, day);
    states.set(r.wordId, { ...next, firstDay: before?.firstDay ?? day, lastDay: r.free ? before.lastDay : day });
  }
  return states;
}

// 文法の復習。log は [{ grammarId, isCorrect, timestamp }]。done は 3 文とも並べられた項目。
// 記録を取り始める前に「できた」項目は、今日が復習の日とみなす
export function grammarDue(done, log, today) {
  const states = cardStates(log.map((r) => ({ ...r, wordId: r.grammarId })));
  return Object.entries(done)
    .filter(([, nos]) => nos.length >= 3)
    .map(([id]) => ({ id: Number(id), due: states.get(Number(id))?.due ?? today, stage: states.get(Number(id))?.stage ?? 0 }))
    .filter((g) => g.due <= today)
    .sort((a, b) => a.due - b.due || a.id - b.id)
    .map(({ id, stage }) => ({ id, stage }));
}

// 復習が進むほど、自分で作る形にする: 形を選ぶ → 並べる → 間違いを直す → 自分で言う
export const grammarForm = (stage) => ["choose", "choose", "order", "fix", "say"][stage] ?? "order";

export const isMastered = (state) => state?.stage === MASTERED;

export function dueIds(states, today) {
  return [...states]
    .filter(([, s]) => s.due <= today)
    .sort(([, a], [, b]) => a.due - b.due)
    .map(([id]) => id);
}

// 今日の分。復習を先に取り、1 日の量 (新しい語の目標の DAY_LIMIT 倍) の残りを新しい語に回す。
// 復習が溜まった日は新しい語が減る。今日すでに答えた語は、復習も新しい語も量に数える。
// newIds は覚える順に並べて渡す。
export function planToday(states, newIds, dailyNew, today) {
  const answered = [...states.values()].filter((s) => s.lastDay === today);
  const started = answered.filter((s) => s.firstDay === today).length;
  const left = Math.max(0, dailyNew * DAY_LIMIT - answered.length);
  const reviews = dueIds(states, today).slice(0, left);
  const room = Math.max(0, Math.min(dailyNew - started, left - reviews.length));
  return { reviews, fresh: newIds.filter((id) => !states.has(id)).slice(0, room) };
}

// count 語を全部始めるまでの日数と、復習が増えたころの 1 日の問題数の見込み。
// 毎日全部解いて 9 割正解し、間違えた語はその日のうちに解き直すとして、1 語ずつ進めて数える
export function forecast(count, dailyNew) {
  let seed = 1;
  const isRight = () => (seed = (seed * 48271) % 2147483647) % 10 > 0; // 毎回同じ答えになる、10 回に 1 回の間違い
  const asked = []; // 日ごとの問題数
  const due = []; // due[日] = その日に復習の時期が来る語の状態
  const waiting = []; // 上限を超えて、次の日に回した分も入る
  for (let left = count; left > 0; ) {
    const day = asked.length;
    waiting.push(...(due[day] ?? []));
    const reviews = waiting.splice(0, dailyNew * DAY_LIMIT);
    const fresh = Math.min(left, dailyNew, dailyNew * DAY_LIMIT - reviews.length);
    left -= fresh;
    asked[day] = 0;
    for (const before of [...reviews, ...Array(fresh)]) {
      let state = step(before, isRight(), day);
      asked[day]++;
      if (state.due === day) {
        state = step(state, true, day);
        asked[day]++;
      }
      if (!isMastered(state)) (due[state.due] ??= []).push(state);
    }
  }
  const last = asked.slice(-30);
  return { days: asked.length, perDay: Math.round(last.reduce((sum, n) => sum + n, 0) / last.length) };
}

// 覚え具合に合わせて出題の形を変える: 英→日 → 日→英 → 例文の穴埋め → 音を聞いて意味を選ぶ → 似た語から、意味合いで選ぶ
// 話せるようになりたい人には、意味を見て英語を思い出す形を続ける
export function formFor(state, aim = "read") {
  const stage = state?.stage ?? 0;
  if (aim === "speak") return ["en-ja", "en-ja", "ja-en", "listen"][stage] ?? "ja-en";
  return ["en-ja", "en-ja", "ja-en", "cloze", "listen", "nuance"][stage] ?? "cloze";
}

// 学び始めた語の数を、最初の日から今日まで 1 日ずつ積み上げる
export function growth(states, today) {
  const days = [...states.values()].map((s) => s.firstDay);
  const from = Math.min(...days);
  let sum = 0;
  return Array.from({ length: today - from + 1 }, (_, i) => (sum += days.filter((d) => d === from + i).length));
}

// 今週 (月曜から) に答えた日の数
export function studyDaysThisWeek(results, today) {
  // 1970-01-01 は木曜なので、+3 すると月曜が週の先頭になる
  const week = (day) => Math.floor((day + 3) / 7);
  return new Set(results.map((r) => dayOf(r.timestamp)).filter((d) => week(d) === week(today))).size;
}
