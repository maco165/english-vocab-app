import words, { aliases } from "../data/wordIndex";
import { applyAliases } from "./aliases";
import { savePractice } from "./practice";
import { saveGrammarDone, saveGrammarLog, saveSettings } from "./settings";

const STORAGE_KEY = "vocab-quiz-results";

// 記録の全部。読めないときは空にする (サイトデータを拒否する設定でも、クイズは使えるように)
export function getResults() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    try {
      return applyAliases(JSON.parse(data), aliases);
    } catch {
      // 次の保存で上書きされる前に、壊れた記録を別の名前で残す
      localStorage.setItem(`${STORAGE_KEY}-broken`, data);
      return [];
    }
  } catch {
    return [];
  }
}

// 今の単語データにある単語の記録だけ。数えるときと出題を選ぶときは、必ずこちらを使う
const known = new Set(words.map((w) => w.id));
export const getWordResults = () => getResults().filter((r) => known.has(r.wordId));

// free は自由練習での回答。復習の予定と今日の量の数え方が変わる (srs.js の cardStates)
export function saveResult(wordId, isCorrect, free = false) {
  const results = getResults();
  results.push({ wordId, isCorrect, timestamp: Date.now(), ...(free && { free }) });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
  } catch {
    // 保存できなくても、クイズは続けられるようにする
  }
}

// 読み込んだ記録で置き換える。容量が足りなければ元のまま残して false を返す
export function replaceAll({ results, settings, grammarDone, grammarLog, practice }) {
  const before = localStorage.getItem(STORAGE_KEY);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
    saveSettings(settings);
    saveGrammarDone(grammarDone);
    saveGrammarLog(grammarLog);
    savePractice(practice);
    return true;
  } catch {
    if (before === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, before);
    return false;
  }
}

// 1 回でも正解した単語の id。新しい語を、もう覚えた語にだけつなげるために使う
export const knownIds = () => new Set(getWordResults().filter((r) => r.isCorrect).map((r) => r.wordId));

// 答えた数と正解の数。wordStats は、単語の id → { correct, incorrect }
export function getStats() {
  const results = getWordResults();
  const wordStats = {};
  for (const { wordId, isCorrect } of results) {
    wordStats[wordId] ??= { correct: 0, incorrect: 0 };
    wordStats[wordId][isCorrect ? "correct" : "incorrect"]++;
  }
  return { total: results.length, correct: results.filter((r) => r.isCorrect).length, wordStats };
}

export function resetResults() {
  localStorage.removeItem(STORAGE_KEY);
}
