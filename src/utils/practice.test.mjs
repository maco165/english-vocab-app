import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { TOTALS } from "../data/menu.js";
import { addRead, addSounds, addTalked, getPractice, practiceCounts, savePractice } from "./practice.js";

const store = new Map();
globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
beforeEach(() => store.clear());

test("聞き分けと読む練習の点は、組や文章ごとに、よいほうを残す", () => {
  for (const right of [5, 8, 3]) addSounds("b-v", right);
  addSounds("l-r", 0);
  addRead("tech-01", 2);
  addTalked(13);
  assert.deepEqual(getPractice(), { read: { "tech-01": 2 }, sounds: { "b-v": 8, "l-r": 0 }, talked: [13], tried: [] });
});

test("聞き分けの点を残す前の記録も、そのまま読める", () => {
  store.set("vocab-practice", JSON.stringify({ read: { "tech-01": 2 }, talked: [1, 2], tried: ["OK."] }));
  assert.deepEqual(getPractice(), { read: { "tech-01": 2 }, sounds: {}, talked: [1, 2], tried: ["OK."] });
  assert.deepEqual(practiceCounts(), { talk: [2, TOTALS.talk], read: [1, TOTALS.read], sounds: [0, TOTALS.sounds] });
});

test("あとで中身が減っても、やった数は全部の数を超えない", () => {
  const many = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`old-${i}`, 1]));
  savePractice({ read: many(TOTALS.read + 1), sounds: many(TOTALS.sounds + 1), talked: Array.from({ length: TOTALS.talk + 1 }, (_, i) => i), tried: [] });
  for (const [n, total] of Object.values(practiceCounts())) assert.equal(n, total);
});
