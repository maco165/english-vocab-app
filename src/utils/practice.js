// 読む練習・会話・学習のタネの記録。{ read: { 文章の id: 正解の数 }, talked: [文法の id], tried: [タネの英文] }
const KEY = "vocab-practice";

const isText = (v) => typeof v === "string" && v.length < 300;

export function cleanPractice(raw) {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const read = p.read && typeof p.read === "object" && !Array.isArray(p.read) ? p.read : {};
  return {
    read: Object.fromEntries(Object.entries(read).filter(([id, n]) => isText(id) && Number.isInteger(n) && n >= 0 && n <= 9)),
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
export function addRead(id, right) {
  const p = getPractice();
  savePractice({ ...p, read: { ...p.read, [id]: Math.max(p.read[id] ?? 0, right) } });
}

export function addTalked(grammarId) {
  const p = getPractice();
  savePractice(cleanPractice({ ...p, talked: [...p.talked, grammarId] }));
}

export function addTried(en) {
  const p = getPractice();
  savePractice(cleanPractice({ ...p, tried: [...p.tried, en] }));
}
