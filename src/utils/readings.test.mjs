import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { audioList } from "../../scripts/audio-list.mjs";
import { CONTRASTS, UNCLEAR, voicesFor } from "../data/sounds.js";
import { conversationPrompt } from "./askAi.js";
import { findItems, findWords } from "./findWords.js";
import { audioKey, VOICES } from "./voice.js";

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

test("「聞く」で鳴らす英文には、どれも作った音声がある。使わない音声は残さない", () => {
  const keys = new Map(audioList().map(([voice, text]) => [audioKey(voice, text), `${voice} ${text}`]));
  assert.equal(keys.size, audioList().length, "音声の鍵が重なった");
  const files = new Set(readdirSync(join(import.meta.dirname, "../../public/audio")));
  // 無いと、その文だけ端末の声になり、声が 2 種類になる。scripts/make-audio.py で作る
  const missing = [...keys].filter(([key]) => !files.has(`${key}.mp3`)).map(([, said]) => said);
  assert.equal(missing.length, 0, `音声が無い: ${missing.slice(0, 5).join(" / ")}`);
  assert.deepEqual([...files].filter((f) => !keys.has(f.replace(".mp3", ""))), []);
});

test("画面の「聞く」が鳴らす英文は、どれも音声の一覧に入っている", () => {
  const dir = join(import.meta.dirname, "../components");
  const said = readdirSync(dir).filter((f) => f.endsWith(".jsx")).flatMap((f) =>
    [...readFileSync(join(dir, f), "utf8").matchAll(/<Say text=\{((?:[^{}]|\{[^{}]*\})+?)\}(?: |\/)|\bspeak\(([^,)]+(?:\([^)]*\))?)/g)].map((m) => `${f.slice(0, -4)} ${m[1] ?? m[2]}`)
  );
  // 「聞く」を足したら、鳴らす英文を scripts/audio-list.mjs にも足してから、ここに書く
  assert.deepEqual([...new Set(said)].sort(), [
    "GrammarCheck task.answers[0]", "GrammarList orderTask(ex).answers[0]", "GrammarStage filled(task)", "GrammarStage right", "GrammarStage task.en",
    "LineWords phrase", "LineWords word.english", "Meaning s.example", "NewWords w.english", "Question word.english", "Reader line.en", "Reader lines[i].en",
    "Result correctWord.english", "Say text", "Seed seed.en", "Settings SAMPLE", "Sounds word", "Talk role.starter", "WordList w.english",
  ]);
  const sample = /const SAMPLE = "([^"]+)"/.exec(readFileSync(join(dir, "Settings.jsx"), "utf8"))[1];
  assert.ok(audioList().some(([voice, text]) => voice === VOICES[0] && text === sample), sample);
});

test("読みの直しは、いま使う英文と、その中の語にだけ書いてある", () => {
  const { words: always, texts } = JSON.parse(readFileSync(join(import.meta.dirname, "../../scripts/audio-readings.json"), "utf8"));
  const list = audioList().filter((x) => x.length === 2).map(([, text]) => text);
  const has = (text, word) => new RegExp(`(?<![\\w-])${word}(?![\\w-])`).test(text);
  assert.deepEqual(Object.keys(always).filter((word) => !list.some((text) => has(text, word))), []);
  assert.deepEqual(Object.entries(texts).filter(([text, fix]) => !list.includes(text) || Object.keys(fix).some((word) => !has(text, word))), []);
});

test("聞き分けの組は、2 語の違いがはっきりした声だけを 2 人以上使う", () => {
  const pairs = CONTRASTS.flatMap((c) => c.pairs);
  // 組や声の名前を書き違えると、外したはずの声が残る
  assert.deepEqual(Object.keys(UNCLEAR).filter((k) => !pairs.some((p) => p.join(" ") === k)), []);
  assert.deepEqual(Object.values(UNCLEAR).flat().filter((v) => !VOICES.includes(v)), []);
  for (const pair of pairs) {
    const voices = voicesFor(pair).map((i) => VOICES[i]);
    assert.ok(voices.length >= 2, pair.join("/"));
    assert.deepEqual(VOICES.filter((v) => !voices.includes(v)), UNCLEAR[pair.join(" ")] ?? [], pair.join("/"));
  }
  // 画面も、組の声だけを鳴らす (外した声の音声は無いので、端末の読み上げになってしまう)
  assert.match(readFileSync(join(import.meta.dirname, "../components/Sounds.jsx"), "utf8"), /const voices = voicesFor\(pair\);\s+const say = \(word\) => speak\(word, \{ voice: voices\[at % voices\.length\]/);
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
  assert.deepEqual(names("Using two sites, he goes riding."), ["use", "site", "go", "ride"]); // us、sit、rid ではない
  assert.deepEqual(names("Mom's bus leaves soon, so she won't wait."), ["mom", "bus", "leave", "soon", "wait"]); // leaf、win ではない
  assert.deepEqual(names("first-year students"), ["first", "year", "student"]); // つないだ語は、収録に無ければ分ける
  let known = 0;
  let lines = 0;
  for (const key of ["tech", "exam", "talk", "admire"]) for (const r of read(`readings/${key}.json`)) for (const l of r.lines) {
    lines++;
    if (names(l.en).length > 0) known++;
  }
  assert.ok(known / lines > 0.97, `単語が見つかる文 ${known} / ${lines}`);
});

test("分けると意味が変わる言い方は、ひとかたまりで出す", () => {
  const byText = new Map(words.map((w) => [w.english.toLowerCase(), w]));
  const notes = {
    phrases: { "excuse me": "すみません", "look for": "〜を探す", "look forward to": "〜を楽しみにする", "thank you": "ありがとう", "come on": "さあ" },
    lines: { "The bus stop is far.": { stop: "停留所" }, "I saw Mr. Brown.": { see: "見かける", brown: "" }, "Can you come on Friday?": { "come on": "（曜日に）来る" } },
  };
  const items = (text) => findItems(text, byText, notes).map((x) => `${x.phrase ?? x.word.english} ${x.ja}`);
  assert.deepEqual(items("Excuse me. Does the bus to the station stop here?"), ["excuse me すみません", "bus バス", "station 駅", "stop 止まる"]);
  assert.deepEqual(items("He is looking for his key."), ["look for 〜を探す", "key 鍵"]); // 変化した形も同じ言い方
  assert.deepEqual(items("I look forward to it."), ["look forward to 〜を楽しみにする"]); // 長いほうを先に選ぶ
  assert.deepEqual(items("The bus stop is far."), ["bus バス", "stop 停留所", "far 遠くに"]); // その文での意味
  assert.deepEqual([items("Come on, Ken!"), items("Can you come on Friday?")], [["come on さあ"], ["come on （曜日に）来る", "Friday 金曜日"]]); // 言い方の意味も、文ごとに変えられる
  assert.deepEqual(items("I saw Mr. Brown."), ["see 見かける"]); // saw (のこぎり) でなく see にする。名前は見せない
  assert.deepEqual(items("Thanks. You are here."), ["thanks 感謝"]); // 文の切れ目をまたいだ thank you にしない
  assert.deepEqual(findItems("Excuse me.", byText, notes)[0].words.map((w) => w.english), ["excuse"]); // 中の語も見られる
});

test("言い方と、その文での意味は、実際の文と語に結びつく", () => {
  const byText = new Map(words.map((w) => [w.english.toLowerCase(), w]));
  const notes = read("linePhrases.json");
  const texts = ["tech", "exam", "talk", "admire"].flatMap((key) => read(`readings/${key}.json`)).concat(read("conversations.json"));
  const lines = new Set(texts.flatMap((t) => t.lines).map((l) => l.en.replace(/^[AB]: /, "")));
  const used = new Set([...lines].flatMap((en) => findItems(en, byText, notes)).map((x) => x.phrase));
  assert.deepEqual(Object.keys(notes.phrases).filter((p) => !used.has(p)), [], "どの文にも出てこない言い方");
  for (const [en, own] of Object.entries(notes.lines)) {
    assert.ok(lines.has(en), `そのような文は無い: ${en}`);
    const keys = (notes) => findItems(en, byText, notes).map((x) => x.phrase ?? x.word.english.toLowerCase());
    const [shown, plain] = [keys(notes), keys({ ...notes, lines: {} })];
    for (const [key, ja] of Object.entries(own)) assert.ok((ja ? shown : plain).includes(key), `文に出てこない語: ${en} (${key})`);
  }
});
