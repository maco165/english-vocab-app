import { aliases } from "../data/words";
import { applyAliases } from "./aliases";
import { cleanSettings } from "./backup";

const STORAGE_KEY = "vocab-quiz-results";
const SETTINGS_KEY = "vocab-settings";

export function getResults() {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? applyAliases(JSON.parse(data), aliases) : [];
}

export function saveResult(wordId, isCorrect) {
  const results = getResults();
  results.push({
    wordId,
    isCorrect,
    timestamp: Date.now(),
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
}

export function getSettings() {
  try {
    return cleanSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY)));
  } catch {
    return cleanSettings(null);
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// 読み込んだ記録で置き換える。容量が足りなければ元のまま残して false を返す
export function replaceAll({ results, settings }) {
  const before = localStorage.getItem(STORAGE_KEY);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
    saveSettings(settings);
    return true;
  } catch {
    if (before === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, before);
    return false;
  }
}

export function getStats() {
  const results = getResults();
  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const incorrect = total - correct;
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0;

  // 単語ごとの統計（連続正解数を含む）
  const wordStats = {};
  results.forEach((r) => {
    if (!wordStats[r.wordId]) {
      wordStats[r.wordId] = { correct: 0, incorrect: 0, streak: 0 };
    }
    if (r.isCorrect) {
      wordStats[r.wordId].correct++;
      wordStats[r.wordId].streak++;
    } else {
      wordStats[r.wordId].incorrect++;
      wordStats[r.wordId].streak = 0;
    }
  });

  return { total, correct, incorrect, rate, wordStats };
}

export function resetResults() {
  localStorage.removeItem(STORAGE_KEY);
}
