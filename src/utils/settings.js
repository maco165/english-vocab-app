// 設定の読み書き。単語データに頼らないので、最初の画面を描く前に読める
import { cleanGrammarDone, cleanSettings } from "./backup";

const SETTINGS_KEY = "vocab-settings";
const FIND_KEY = "vocab-find";
const GRAMMAR_KEY = "vocab-grammar";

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
}
