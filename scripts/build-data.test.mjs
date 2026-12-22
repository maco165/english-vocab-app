import assert from "node:assert/strict";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "./build-data.mjs";
import { applyAliases } from "../src/utils/aliases.js";
import { isAmbiguous, makeChoices } from "../src/utils/question.js";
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

test("使わなくなった id の記録を、今の単語の記録として読む", () => {
  const { aliases } = buildData();
  const read = applyAliases([{ wordId: 554, isCorrect: false }, { wordId: 5, isCorrect: true }], aliases);
  assert.deepEqual(read, [{ wordId: 37, isCorrect: false }, { wordId: 5, isCorrect: true }]);
});

test("選択肢は同じ品詞の 4 語で、正解が 2 つにならない", () => {
  const { words } = buildData();
  for (const word of words) {
    const choices = makeChoices(word, words);
    assert.equal(new Set(choices.map((c) => c.id)).size, 4);
    for (const c of choices) {
      for (const d of choices) assert.ok(c === d || !isAmbiguous(c, d), `${word.english}: ${c.english} と ${d.english}`);
    }
    if (["noun", "verb", "adjective"].includes(word.senses[0].pos)) {
      assert.ok(choices.every((c) => c.senses[0].pos === word.senses[0].pos), word.english);
    }
  }
});

// 単元 1 の先頭の 2 語を、類義語として繋ぐ行
function sameUnit() {
  const [a, b] = buildData().words.filter((w) => w.unit === 1).slice(0, 2);
  return `${a.id},${a.english},${b.id},${b.english},synonym\n`;
}

// 1 か所だけ壊したデータで、狙った検査が落ちることを確かめる
const broken = [
  ["単語の重複 (大文字違い)", "words", (s) => s + "2000,Abandon\n", /words\.csv 1002 行目: UNIQUE/],
  ["id の重複", "words", (s) => s + "1,newword\n", /UNIQUE/],
  ["数字でない id", "words", (s) => s + "5x,newword\n", /words\.csv 1002 行目/],
  ["空の単語", "words", (s) => s + "2000,\n", /CHECK/],
  ["存在しない単語の意味", "senses", (s) => s + "9999,1,noun,訳,Ex.,例。\n", /FOREIGN KEY/],
  ["空の和訳", "senses", (s) => s.replace("能力,", ","), /senses\.csv 3 行目: CHECK/],
  ["列の過不足", "senses", (s) => s + "1,2,訳\n", /列が 3 個/],
  ["意味の無い単語", "words", (s) => s + "1002,newword\n", /意味が 1 つも無い/],
  ["意味の番号が飛ぶ", "senses", (s) => s + "1,3,verb,訳,Ex.,例。\n", /連番でない/],
  ["やめた id の再利用", "aliases", (s) => s + "1,2\n", /やめた id/],
  ["見出しの違い", "words", (s) => s.replace("id,word", "id,english"), /見出し/],
  ["閉じていない引用符", "words", (s) => s + '2000,"newword\n', /words\.csv: 1002 行目: 引用符/],
  ["閉じた引用符の後ろの文字", "senses", (s) => s.replace("能力,", '"能力"x,'), /閉じた引用符/],
  ["全角空白だけの和訳", "senses", (s) => s.replace("能力,", "\u3000,"), /前後の空白/],
  ["改行しない空白の付いた重複", "words", (s) => s + "1002,\u00a0abandon\n", /前後の空白/],
  ["消した単語の読み替え忘れ", "words", (s) => s + "1003,newword\n", /aliases\.csv にも無い/, "1003,1,noun,訳,Ex.,例。\n"],
  ["決めていない品詞", "senses", (s) => s.replace("2,1,noun,", "2,1,名詞,"), /CHECK/],
  ["存在しない単語への繋がり", "links", (s) => s + "1,abandon,9999,x,synonym\n", /FOREIGN KEY/],
  ["逆向きの繋がり", "links", (s) => s + "9,adequate,1,abandon,antonym\n", /CHECK/],
  ["繋がりの id と単語の食い違い", "links", (s) => s + "1,ability,9,adequate,antonym\n", /食い違い/],
  ["同じ単元の類義語", "links", (s) => s + sameUnit(), /同じ単元/],
  ["単元の抜け", "units", (s) => s.replace(/\n[^\n]*,abandon\n/, "\n"), /単元に入っていない/],
  ["決めていないレベル", "lists", (s) => s.replace(",B1\n", ",B9\n"), /CHECK/],
  ["例文の無い文法", "grammar_examples", (s) => s.replace(/\n1,\d,[^\n]*/g, ""), /例文の無い文法/],
  ["決めていない学校段階", "grammar", (s) => s.replace(",junior\n", ",中学校\n"), /CHECK/],
  ["UTF-8 でない", "senses", () => Buffer.from([0x94, 0x5c, 0x97, 0xcd]), /UTF-8/],
];
for (const [name, table, mutate, expected, sense = ""] of broken) {
  test(`壊すと落ちる: ${name}`, () => {
    const dir = mkdtempSync(join(tmpdir(), "vocab-"));
    try {
      cpSync(DATA, dir, { recursive: true });
      const file = join(dir, `${table}.csv`);
      const before = readFileSync(file, "utf8");
      const after = mutate(before);
      assert.notEqual(after, before);
      writeFileSync(file, after);
      if (sense) appendFileSync(join(dir, "senses.csv"), sense);
      assert.throws(() => buildData(dir), expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
