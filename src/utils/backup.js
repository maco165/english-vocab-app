// 記録と設定の書き出し・読み込み。ファイルは人の手を通るので、読むときに形を全部確かめる。

import { EXAMS } from "./exams.js";

const APP = "english-vocab-app";
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export const DAILY_CHOICES = [5, 10, 20];
export const COLOR_MODES = ["light", "dark", "system"];
export const DEFAULT_SETTINGS = {
  dailyNew: 10,
  weeklyDays: 0, // 0 は目標なし
  exam: "all",
  examDate: "", // YYYY-MM-DD
  colorMode: "light",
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
    examDate: pick("examDate", (v) => typeof v === "string" && isDate(v)),
    colorMode: pick("colorMode", (v) => COLOR_MODES.includes(v)),
  };
}

export function exportText(results, settings, now) {
  return JSON.stringify({ app: APP, version: 1, exportedAt: now.toISOString(), settings, results });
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
    .map(({ wordId, isCorrect, timestamp }) => ({ wordId, isCorrect, timestamp }))
    .sort((a, b) => a.timestamp - b.timestamp);
  return { results, settings: cleanSettings(data.settings) };
}
