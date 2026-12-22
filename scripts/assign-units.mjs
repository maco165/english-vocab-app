// まだ単元に入っていない語を、レベルごとの 10 語の単元に割り当てて data/units.csv に足す。
// 決めた割り当ては動かさない (学習の途中で単元の中身が変わらないようにするため)。
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatCsv, parseCsv } from "./csv.mjs";

const DATA = process.argv[2] ?? join(import.meta.dirname, "../data");
const SIZE = 10;
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "none"];

const read = (name) => parseCsv(readFileSync(join(DATA, name), "utf8")).slice(1).map((r) => r.cells);
const level = new Map();
const rank = new Map();
for (const [id, , list, value] of read("lists.csv")) {
  if (list === "CEFR-J" || list === "Octanove") level.set(id, value);
  // 基本語 → TOEIC → 学術語の順に、それぞれよく使う語から並べる
  else rank.set(id, Math.min(rank.get(id) ?? Infinity, { NGSL: 0, TSL: 1e5, NAWL: 2e5 }[list] + Number(value)));
}
// 一緒に覚えると混ざりやすい組は、同じ単元に入れない
const clash = new Map();
for (const [a, , b, , type] of read("links.csv")) {
  if (type !== "synonym" && type !== "confusable") continue;
  for (const [x, y] of [[a, b], [b, a]]) clash.set(x, (clash.get(x) ?? new Set()).add(y));
}

const units = new Map(); // 単元 → { level, ids }
const placed = new Set();
for (const [unit, lv, , id] of read("units.csv")) {
  if (!units.has(unit)) units.set(unit, { level: lv, ids: [] });
  units.get(unit).ids.push(id);
  placed.add(id);
}
const words = read("words.csv");
const wordOf = new Map(words);
const waiting = words.map(([id]) => id).filter((id) => !placed.has(id));
waiting.sort((a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity) || a - b);
for (const id of waiting) {
  const lv = level.get(id) ?? "none";
  const open = [...units.values()].find(
    (u) => u.level === lv && u.ids.length < SIZE && !u.ids.some((x) => clash.get(id)?.has(x))
  );
  if (open) open.ids.push(id);
  else {
    // 欠番があっても今ある単元を上書きしないよう、いちばん大きい番号の次を使う
    const next = Math.max(0, ...[...units.keys()].map(Number)) + 1;
    units.set(String(next), { level: lv, ids: [id] });
  }
}
const rows = [...units]
  .sort(([a, x], [b, y]) => LEVELS.indexOf(x.level) - LEVELS.indexOf(y.level) || a - b)
  .flatMap(([unit, u]) => u.ids.map((id, i) => [unit, u.level, i + 1, id, wordOf.get(id)]));
writeFileSync(join(DATA, "units.csv"), formatCsv(["unit", "level", "position", "word_id", "word"], rows));
console.log(`units.csv: ${units.size} 単元 (新しく ${waiting.length} 語)`);
