import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { audioList } from "../../scripts/audio-list.mjs";
import { CONTRASTS } from "../data/sounds.js";
import { conversationPrompt } from "./askAi.js";
import { findWords } from "./findWords.js";
import { audioKey } from "./voice.js";

const read = (name) => JSON.parse(readFileSync(join(import.meta.dirname, "../data", name), "utf8"));
const { grammar, words } = buildData();
const ids = new Set(grammar.map((g) => g.id));

const checkQuestions = (name, list) => {
  for (const q of list) {
    assert.equal(new Set(q.choices).size, 3, `${name}: ${q.q}`);
    assert.ok([0, 1, 2].includes(q.answer) && q.why, `${name}: ${q.q}`);
  }
};

test("読む文章は、文法の番号・問い・根拠の行がそろっている", () => {
  const seen = new Set();
  for (const key of ["tech", "exam", "talk", "admire"]) {
    for (const r of read(`readings/${key}.json`)) {
      assert.ok(!seen.has(r.id) && r.id.startsWith(`${key}-`), r.id);
      seen.add(r.id);
      for (const l of r.lines) assert.ok(l.en && l.ja && (l.grammar === null || ids.has(l.grammar)), `${r.id}: ${l.en}`);
      if (key === "talk") for (const l of r.lines) assert.match(l.en, /^[AB]: /, r.id);
      assert.equal(r.questions.length, 3);
      for (const q of r.questions) assert.ok(q.line >= 0 && q.line < r.lines.length, r.id);
      checkQuestions(r.id, r.questions);
    }
  }
  assert.equal(seen.size, 44);
});

test("会話は、文法の地図の順に、全部の項目に 1 つずつある", () => {
  const list = read("conversations.json");
  assert.deepEqual(list.map((c) => c.grammar), grammar.map((g) => g.id));
  for (const c of list) {
    c.lines.forEach((l, i) => assert.ok("ABC".includes(l.who) && l.who !== c.lines[i - 1]?.who, c.title));
    checkQuestions(c.title, c.questions);
    checkQuestions(c.title, c.translate.map((t) => ({ ...t, q: c.lines[t.line].en })));
    const text = conversationPrompt(c, grammar.find((g) => g.id === c.grammar));
    assert.ok(text.includes(c.role.goal) && text.includes(c.role.starter) && [...text].length < 900, c.title);
  }
});

test("音声の鍵は重ならず、一覧に載せた音声は全部ある", () => {
  const list = audioList();
  const keys = new Set(list.map(([voice, text]) => audioKey(voice, text)));
  assert.equal(keys.size, list.length);
  for (const key of read("audio.json")) {
    assert.ok(keys.has(key), `使っていない音声 ${key}`);
    assert.ok(existsSync(join(import.meta.dirname, `../../public/audio/${key}.mp3`)), key);
  }
});

test("音声の作り方を選んだ表には、いま使う語と文だけがあり、聞き分けの組は同じ作り方にそろえてある", () => {
  const used = new Set(audioList().map(([voice, text]) => `${voice} ${text}`));
  const takes = Object.entries(JSON.parse(readFileSync(join(import.meta.dirname, "../../scripts/audio-takes.json"), "utf8")));
  assert.deepEqual(takes.flatMap(([voice, rows]) => Object.keys(rows).map((text) => `${voice} ${text}`)).filter((x) => !used.has(x)), []);
  // 片方だけ変えると、その語だけ長くなり、音を聞き分けなくても答えが分かる
  const pairs = CONTRASTS.flatMap((c) => c.pairs);
  assert.deepEqual(takes.flatMap(([voice, rows]) => pairs.filter(([a, b]) => rows[a] !== rows[b]).map((p) => `${voice} ${p.join("/")}`)), []);
});

test("変化した形も、もとの収録語に結びつく", () => {
  const byText = new Map(words.map((w) => [w.english.toLowerCase(), w]));
  const names = (text) => findWords(text, byText).map((w) => w.english);
  assert.deepEqual(names("She went out and carried two boxes to the children."), ["go", "out", "carry", "box", "child"]);
  assert.deepEqual(names("Is it the one that he has?"), []);
  let known = 0;
  let lines = 0;
  for (const key of ["tech", "exam", "talk", "admire"]) for (const r of read(`readings/${key}.json`)) for (const l of r.lines) {
    lines++;
    if (names(l.en).length > 0) known++;
  }
  assert.ok(known / lines > 0.97, `単語が見つかる文 ${known} / ${lines}`);
});
