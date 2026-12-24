// 記録と設定の書き出し・読み込み。ファイルは人の手を通るので、読むときに形を全部確かめる。

import { pathOf } from "../data/paths.js";
import { cleanPractice } from "./practice.js";
import { EXAMS, STARTS } from "./exams.js";

const APP = "english-vocab-app";
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export const DAILY_CHOICES = [5, 10, 20];
export const AIMS = { read: "読める", speak: "話せる" };
export const COLOR_MODES = ["light", "dark", "system"];
// 読み上げの速さ。ふつうを 1 とした倍率
export const SPEED_CHOICES = [[0.6, "0.6 倍"], [0.8, "0.8 倍"], [1, "ふつう"], [1.2, "1.2 倍"]];

export const DEFAULT_SETTINGS = {
  dailyNew: 10,
  weeklyDays: 0, // 0 は目標なし
  exam: "all",
  path: "", // 学ぶ理由 (data/paths.js の key)。"" は決めていない
  aim: "", // 目指す力。"" は決めていない
  start: "A1", // 新しい単語を始める段階
  examDate: "", // YYYY-MM-DD
  colorMode: "light",
  speed: 1, // 読み上げの速さ
};

export const isDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
};

// 知らない値や壊れた値は、その項目だけ既定に戻す
export function cleanSettings(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const pick = (key, ok) => (ok(s[key]) ? s[key] : DEFAULT_SETTINGS[key]);
  return {
    dailyNew: pick("dailyNew", (v) => DAILY_CHOICES.includes(v)),
    weeklyDays: pick("weeklyDays", (v) => Number.isInteger(v) && v >= 0 && v <= 7),
    exam: pick("exam", (v) => typeof v === "string" && (v === "all" || Object.hasOwn(EXAMS, v))),
    path: pick("path", (v) => v === "" || pathOf(v) !== null),
    aim: pick("aim", (v) => v === "" || (typeof v === "string" && Object.hasOwn(AIMS, v))),
    start: pick("start", (v) => typeof v === "string" && Object.hasOwn(STARTS, v)),
    examDate: pick("examDate", (v) => typeof v === "string" && isDate(v)),
    colorMode: pick("colorMode", (v) => COLOR_MODES.includes(v)),
    speed: pick("speed", (v) => SPEED_CHOICES.some(([n]) => n === v)),
  };
}

// 並べられた文法の例文。{ 文法の id: [例文の番号] }。知らない形のものは捨てる
export function cleanGrammarDone(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([id, nos]) => /^\d+$/.test(id) && Array.isArray(nos))
      .map(([id, nos]) => [id, [...new Set(nos.filter((n) => Number.isInteger(n) && n >= 0))]])
  );
}

// 文法の復習の記録。形の違うものと、先の日付のものは捨てる
export function cleanGrammarLog(raw, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r) => r && Number.isInteger(r.grammarId) && typeof r.isCorrect === "boolean" && Number.isFinite(r.timestamp) && r.timestamp >= 0 && r.timestamp <= now + 86400000)
    .map(({ grammarId, isCorrect, timestamp }) => ({ grammarId, isCorrect, timestamp }))
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function exportText({ results, settings, grammarDone, grammarLog, practice }, now) {
  return JSON.stringify({ app: APP, version: 1, exportedAt: now.toISOString(), settings, results, grammarDone, grammarLog, practice });
}

// 読めなければ null
export function parseBackup(text, now = Date.now()) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.app !== APP || data.version !== 1 || !Array.isArray(data.results)) return null;
  const ok = data.results.every(
    (r) =>
      r &&
      Number.isInteger(r.wordId) &&
      typeof r.isCorrect === "boolean" &&
      Number.isFinite(r.timestamp) &&
      r.timestamp >= 0 &&
      r.timestamp <= now + 86400000 // 先の日付の記録があると、復習の予定が狂う
  );
  if (!ok) return null;
  const results = data.results
    .map(({ wordId, isCorrect, timestamp, free }) => ({ wordId, isCorrect, timestamp, ...(free === true && { free }) }))
    .sort((a, b) => a.timestamp - b.timestamp);
  return {
    results,
    settings: cleanSettings(data.settings),
    grammarDone: cleanGrammarDone(data.grammarDone),
    grammarLog: cleanGrammarLog(data.grammarLog, now),
    practice: cleanPractice(data.practice),
  };
}
