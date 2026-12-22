import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "./build-data.mjs";
import { formatCsv, parseCsv } from "./csv.mjs";

const DATA = join(import.meta.dirname, "../data");

test("CSV は書いて読むと元に戻る", () => {
  const rows = [["a,b", 'say "hi"', "改行\nあり", ""], ["1", "2", "3", "4"]];
  assert.deepEqual(parseCsv(formatCsv(["w", "x", "y", "z"], rows)).slice(1).map((r) => r.cells), rows);
});

test("今のデータが検査を通る", () => {
  const { words, aliases } = buildData();
  assert.equal(new Set(words.map((w) => w.id)).size, words.length);
  assert.equal(aliases[554], 37);
  assert.equal(words.find((w) => w.id === 37).japanese, "代わりに、〜のために");
});

// 1 か所だけ壊したデータで、狙った検査が落ちることを確かめる
const broken = [
  ["単語の重複 (大文字違い)", "words", (s) => s + "2000,Abandon\n", /words\.csv 1002 行目: UNIQUE/],
  ["id の重複", "words", (s) => s + "1,newword\n", /UNIQUE/],
  ["数字でない id", "words", (s) => s + "5x,newword\n", /words\.csv 1002 行目/],
  ["空の単語", "words", (s) => s + "2000,\n", /CHECK/],
  ["存在しない単語の意味", "senses", (s) => s + "9999,1,訳,Ex.,例。\n", /FOREIGN KEY/],
  ["空の和訳", "senses", (s) => s.replace("能力,", ","), /senses\.csv 3 行目: CHECK/],
  ["列の過不足", "senses", (s) => s + "1,2,訳\n", /列が 3 個/],
  ["意味の無い単語", "words", (s) => s + "2000,newword\n", /意味が 1 つも無い/],
  ["意味の番号が飛ぶ", "senses", (s) => s + "1,3,訳,Ex.,例。\n", /連番でない/],
  ["やめた id の再利用", "aliases", (s) => s + "1,2\n", /やめた id/],
  ["見出しの違い", "words", (s) => s.replace("id,word", "id,english"), /見出し/],
  ["閉じていない引用符", "words", (s) => s + '2000,"newword\n', /引用符/],
];
for (const [name, table, mutate, expected] of broken) {
  test(`壊すと落ちる: ${name}`, () => {
    const dir = mkdtempSync(join(tmpdir(), "vocab-"));
    try {
      cpSync(DATA, dir, { recursive: true });
      const file = join(dir, `${table}.csv`);
      const before = readFileSync(file, "utf8");
      const after = mutate(before);
      assert.notEqual(after, before);
      writeFileSync(file, after);
      assert.throws(() => buildData(dir), expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
