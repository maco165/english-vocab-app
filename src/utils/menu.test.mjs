import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { MENU, PRACTICES, tabOf, TOTALS } from "../data/menu.js";
import { CONTRASTS } from "../data/sounds.js";
import { buildData } from "../../scripts/build-data.mjs";

const read = (name) => JSON.parse(readFileSync(join(import.meta.dirname, "../data", name), "utf8"));

test("ホームや Q&A に出す会話・文章・聞き分け・文法の数は、中身の数と同じ", async () => {
  const readings = ["tech", "exam", "talk", "admire"].flatMap((key) => read(`readings/${key}.json`));
  const { grammar } = await buildData();
  assert.deepEqual(TOTALS, { talk: read("conversations.json").length, read: readings.length, sounds: CONTRASTS.length, grammar: grammar.length });
});

test("練習の 5 つはどれを開いても「練習」が光り、ほかの画面もメニューのどれかに入る", () => {
  for (const [key] of PRACTICES) assert.equal(tabOf(key), "talk", key);
  const keys = MENU.map(([key]) => key);
  for (const key of ["quiz", "find", "path", "words", "grammar"]) assert.ok(keys.includes(tabOf(key)), key);
  for (const key of ["settings", "stats", "qa"]) assert.equal(tabOf(key), "settings", key);
});
