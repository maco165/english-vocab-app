import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildData } from "../../scripts/build-data.mjs";
import { aiLinks, grammarPrompt, wordPrompt } from "./askAi.js";
import { GOALS, goalFor, isRightOrder, orderTask, progress } from "./grammarGoals.js";
import { formFor } from "./srs.js";

const { grammar, words } = buildData();

test("どの例文も、日本語と英語に分かれ、2 語以上の並べ替えになる", () => {
  for (const g of grammar) {
    for (const ex of g.examples) {
      const task = orderTask(ex);
      assert.ok(task.words.length >= 2 && task.words.every(Boolean), ex.en);
      assert.ok(task.answers.every((a) => /^[\x20-\x7e]+[.?!]$/.test(a)), ex.en);
      assert.match(task.ja, /[ぁ-んァ-ヶ一-龠]/, ex.en);
      assert.ok(isRightOrder(task, task.words), ex.en);
      assert.ok(!isRightOrder(task, [...task.words].reverse()), ex.en);
      // 別の語順は、同じ語の並べ替えでなければ作れない
      for (const a of task.answers) assert.deepEqual(a.replace(/[.,]/g, "").split(" ").sort(), task.answers[0].replace(/[.,]/g, "").split(" ").sort());
      for (const a of task.answers) assert.deepEqual(a.split(" ").sort(), [...task.words].sort(), `${a}: 句読点の位置が違うと作れない`);
    }
  }
});

test("ゴールは段階を重ねて増え、3 文できた項目だけを数える", () => {
  const totals = GOALS.map((g) => progress(grammar, {}, g).total);
  assert.ok(totals[0] > 0 && totals[0] < totals[1] && totals[1] < totals[2]);
  assert.equal(totals[2], grammar.filter((g) => g.stage !== "none").length);
  const [first, second] = grammar.filter((g) => g.stage === "elementary");
  const start = progress(grammar, {}, GOALS[0]);
  assert.deepEqual([start.count, start.next.id], [0, first.id]);
  assert.equal(progress(grammar, { [first.id]: [0, 1] }, GOALS[0]).count, 0);
  const one = progress(grammar, { [first.id]: [0, 1, 2] }, GOALS[0]);
  assert.deepEqual([one.count, one.next.id], [1, second.id]);
  const all = Object.fromEntries(grammar.map((g) => [g.id, [0, 1, 2]]));
  assert.equal(progress(grammar, all, GOALS[2]).next, null);
  assert.equal(goalFor("eiken-3"), "junior");
  assert.equal(goalFor("toeic"), "high");
});

test("話せるようになりたい人には、日本語から英語の形を続ける", () => {
  const forms = (aim) => [0, 1, 2, 3, 5].map((stage) => formFor({ stage }, aim));
  assert.deepEqual(forms("speak"), ["en-ja", "en-ja", "ja-en", "listen", "ja-en"]);
  assert.deepEqual(forms(""), forms("read"));
  assert.deepEqual([1, 2, 3, 4, 5].map((stage) => formFor({ stage }, "read")), ["en-ja", "ja-en", "cloze", "listen", "nuance"]);
});

test("AI に聞くリンクは、文を壊さず、長すぎれば切る", () => {
  const text = wordPrompt(words[0], words[1]) + "\na&b=c?d #e";
  for (const [, url] of aiLinks(text)) assert.equal(new URL(url).searchParams.get("q"), text);
  assert.equal([...new URL(aiLinks("😀".repeat(3000))[0][1]).searchParams.get("q")].length, 1500);
  assert.ok(!wordPrompt(words[0]).includes("間違え"));
  assert.ok(grammarPrompt(grammar[0], { ja: "あ", mine: "x y", right: "y x" }).includes("「x y」"));
});

test("工程ごとの問題は、文法の全項目にそろい、直した文が元と違う", () => {
  const tasks = JSON.parse(readFileSync(join(import.meta.dirname, "../data/grammarTasks.json"), "utf8"));
  assert.deepEqual(tasks.map((t) => t.grammar), grammar.map((g) => g.id));
  for (const t of tasks) {
    for (const q of [t.notice, ...t.choose]) assert.ok(new Set(q.choices).size === 3 && q.choices[q.answer] && q.why, q.en);
    for (const c of t.choose) assert.equal(c.en.split("___").length, 2, c.en);
    assert.equal(t.choose.length, 2);
    assert.equal(t.fix.parts.join(" "), t.fix.wrong);
    assert.notEqual(t.fix.parts[t.fix.bad], t.fix.right);
    assert.ok(t.say.ja && t.say.en && t.say.hint, t.say.en);
  }
});
