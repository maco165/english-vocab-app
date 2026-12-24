// 設定の読み書き。単語データに頼らないので、最初の画面を描く前に読める
import { pathOf } from "../data/paths";
import { cleanGrammarDone, cleanGrammarLog, cleanSettings } from "./backup";

const SETTINGS_KEY = "vocab-settings";
const FIND_KEY = "vocab-find";
const GRAMMAR_KEY = "vocab-grammar";
const GRAMMAR_LOG_KEY = "vocab-grammar-log";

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

// 単語の目標だけを変える
export function saveGoal(exam) {
  try {
    saveSettings({ ...getSettings(), exam });
  } catch {
    // 保存できなくても、画面は使えるようにする
  }
}

// 学ぶ理由を選ぶ。練習の向きと単語の目標も、その理由に合わせる。空なら理由だけを消す
export function choosePath(path) {
  const settings = getSettings();
  // 前の理由が決めた目標は引き継がない。自分で選んだ試験の目標は残す
  const own = settings.exam === pathOf(settings.path)?.exam ? "all" : settings.exam;
  const next = { ...settings, path: path?.key ?? "", aim: path?.aim ?? "", exam: path?.exam ?? own };
  try {
    saveSettings(next);
  } catch {
    // 保存できなくても、画面は使えるようにする
  }
  return next;
}

// 「どこで詰まっているかを見つける」の前回の結果 (詰まる所の key の配列)。まだなら null
export function getFind() {
  try {
    const walls = JSON.parse(localStorage.getItem(FIND_KEY));
    return Array.isArray(walls) ? walls : null;
  } catch {
    return null;
  }
}

export function saveFind(walls) {
  try {
    localStorage.setItem(FIND_KEY, JSON.stringify(walls));
  } catch {
    // 保存できなくても、結果の画面は見せる
  }
}

export function clearFind() {
  localStorage.removeItem(FIND_KEY);
}

// 並べられた文法の例文 ({ 文法の id: [例文の番号] })
export function getGrammarDone() {
  try {
    return cleanGrammarDone(JSON.parse(localStorage.getItem(GRAMMAR_KEY)));
  } catch {
    return {};
  }
}

export function saveGrammarDone(done) {
  try {
    localStorage.setItem(GRAMMAR_KEY, JSON.stringify(done));
  } catch {
    // 保存できなくても、練習は続けられるようにする
  }
}

export function clearGrammarDone() {
  localStorage.removeItem(GRAMMAR_KEY);
  localStorage.removeItem(GRAMMAR_LOG_KEY);
}

// 文法の復習の記録 ([{ grammarId, isCorrect, timestamp }])
export function getGrammarLog() {
  try {
    return cleanGrammarLog(JSON.parse(localStorage.getItem(GRAMMAR_LOG_KEY)));
  } catch {
    return [];
  }
}

export function saveGrammarLog(log) {
  try {
    localStorage.setItem(GRAMMAR_LOG_KEY, JSON.stringify(log));
  } catch {
    // 保存できなくても、練習は続けられるようにする
  }
}

export const addGrammarResult = (grammarId, isCorrect) =>
  saveGrammarLog([...getGrammarLog(), { grammarId, isCorrect, timestamp: Date.now() }]);
