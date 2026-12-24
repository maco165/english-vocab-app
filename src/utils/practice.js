import { TOTALS } from "../data/menu.js";

// 読む練習・聞き分け・会話・学習のタネの記録。
// { read: { 文章の id: 正解の数 }, sounds: { 組の key: 正解の数 }, talked: [文法の id], tried: [タネの英文] }
const KEY = "vocab-practice";

const isText = (v) => typeof v === "string" && v.length < 300;

// 1 回の問題は 9 問まで。数でない点や、あり得ない点は捨てる
const cleanScores = (raw) =>
  Object.fromEntries(Object.entries(raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}).filter(([id, n]) => isText(id) && Number.isInteger(n) && n >= 0 && n <= 9));

export function cleanPractice(raw) {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    read: cleanScores(p.read),
    sounds: cleanScores(p.sounds),
    talked: Array.isArray(p.talked) ? [...new Set(p.talked.filter(Number.isInteger))] : [],
    tried: Array.isArray(p.tried) ? [...new Set(p.tried.filter(isText))] : [],
  };
}

export function getPractice() {
  try {
    return cleanPractice(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanPractice(null);
  }
}

export function savePractice(practice) {
  try {
    localStorage.setItem(KEY, JSON.stringify(practice));
  } catch {
    // 保存できなくても、練習は続けられるようにする
  }
}

export const clearPractice = () => localStorage.removeItem(KEY);

// よいほうの点を残す
const addBest = (kind) => (id, right) => {
  const p = getPractice();
  savePractice({ ...p, [kind]: { ...p[kind], [id]: Math.max(p[kind][id] ?? 0, right) } });
};
export const addRead = addBest("read");
export const addSounds = addBest("sounds");

export function addTalked(grammarId) {
  const p = getPractice();
  savePractice(cleanPractice({ ...p, talked: [...p.talked, grammarId] }));
}

export function addTried(en) {
  const p = getPractice();
  savePractice(cleanPractice({ ...p, tried: [...p.tried, en] }));
}

// 会話・読む・聞き分けの [やった数, 全部の数]。あとで中身が減っても、全部の数は超えない
export function practiceCounts() {
  const { talked, read, sounds } = getPractice();
  const count = (key, n) => [Math.min(n, TOTALS[key]), TOTALS[key]];
  return { talk: count("talk", talked.length), read: count("read", Object.keys(read).length), sounds: count("sounds", Object.keys(sounds).length) };
}
