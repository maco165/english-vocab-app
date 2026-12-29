import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "./build-data.mjs";
import { FIELDS } from "../src/data/fields.js";
import { CORES } from "../src/data/images.js";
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

test("どの語も意味の仲間に入り、どの分野にも仲間がある", () => {
  const { words, groups } = buildData();
  const inGroups = new Set(groups.flatMap((g) => g.words.map((w) => w[0])));
  assert.deepEqual(words.filter((w) => !inGroups.has(w.id)).map((w) => w.english), []);
  assert.deepEqual([...new Set(groups.map((g) => g.field))].sort(), Object.keys(FIELDS).sort());
});

test("中心のイメージから、2 つより多くの意味へ広がる", () => {
  const run = buildData().words.find((w) => w.english === "run");
  assert.ok(run.core && run.senses.length > 2 && run.senses.every((s) => s.how));
  assert.equal(run.japanese, run.senses.slice(0, 2).map((s) => s.ja).join("、")); // 問題に出す和訳は 2 つまで
});

test("発音記号は、最初に出す意味の読みで、品詞で変わる語には、その品詞の読みも付く", () => {
  const { words } = buildData();
  const read = (english) => words.find((w) => w.english === english).ipa.map((r) => r.filter(Boolean).join(" ")).join(" ");
  assert.equal(read("breakfast"), "/ˈbɹɛkfəst/");
  assert.equal(read("record"), "/ɹɪˈkɔɹd/ noun /ˈɹɛkɚd/");
  assert.equal(read("live"), "/lɪv/ adjective /laɪv/");
});

test("語源の図は、分けると分かりやすい語だけを、2 つに分ける", () => {
  const { words, parts } = buildData();
  const byId = new Map(words.map((w) => [w.id, w]));
  const show = (english) => words.find((w) => w.english === english).etymology.split?.map((p) => p.text).join(" ") ?? null;
  assert.deepEqual(
    Object.fromEntries(["station", "nice", "stage", "collection", "distraction", "independence", "transport", "reduce", "happily", "activity"].map((w) => [w, show(w)])),
    {
      station: null, nice: null, stage: null, // だれでも知っている語と、部品が見えない語
      collection: "collect -ion", distraction: "distract -ion", independence: "in- dependence", // 知っている語の所で止める
      transport: "trans- port", reduce: "re- duce",
      happily: "happy -ly", activity: "active -ity", // 綴りが変わる語
    }
  );
  const inner = (english) => words.find((w) => w.english === english).etymology.split.find((p) => p.word).meaning;
  assert.deepEqual(["disorder", "kindness", "conduction"].map(inner), ["順番、順序", "親切な、優しい", "（熱や電気を）伝える"]); // 注文する・種類・行う、ではない
  const split = words.filter((w) => w.etymology?.split);
  assert.ok(split.length > 700 && split.length < 1100, `${split.length}`);
  for (const w of split) {
    const { split: s } = w.etymology;
    assert.equal(s.length, 2, w.english);
    assert.ok(s.every((p) => p.text && p.meaning && (p.word ? byId.has(p.word) : p.part in parts)), w.english);
    if (!s.some((p) => p.word)) assert.equal(s.map((p) => p.text.replace("-", "")).join(""), w.english.toLowerCase()); // 綴りの全部をおおう
  }
});

test("前置詞の中心のイメージは、図のページと同じ言い方にする", () => {
  const core = new Map(buildData().words.map((w) => [w.english, w.core]));
  assert.deepEqual(CORES.map((c) => [c.word, core.get(c.word)]), CORES.map((c) => [c.word, c.core]));
});

// 全部の語を試すと 1 分ほどかかるので、4 つに分けて、同時に走らせられるようにする
for (const part of [0, 1, 2, 3]) {
  test(`選択肢は同じ品詞の 4 語で、正解が 2 つにならない (${part + 1}/4)`, () => {
    const { words } = buildData();
    for (const word of words.filter((_, i) => i % 4 === part)) {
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
}

test("誤答はレベルの近い語から選ぶ", () => {
  const make = (id, cefr) => ({ id, cefr, senses: [{ pos: "noun", ja: `ことば${id}` }], links: {} }); // 漢字を入れると、同じ訳とみなされる
  const near = Array.from({ length: 20 }, (_, i) => make(i + 1, "A1"));
  const far = Array.from({ length: 200 }, (_, i) => make(i + 100, "C1"));
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(makeChoices(make(999, "A1"), [...far, ...near]).map((c) => c.cefr), ["A1", "A1", "A1", "A1"]);
  }
});

test("単元に欠番があっても、足した語が今の単元を上書きしない", () => {
  const dir = mkdtempSync(join(tmpdir(), "vocab-"));
  try {
    cpSync(DATA, dir, { recursive: true });
    const rows = (name) => parseCsv(readFileSync(join(dir, name), "utf8")).map((r) => r.cells);
    const [head, ...units] = rows("units.csv");
    const kept = units.filter((u) => u[0] !== "1"); // 単元 1 を欠番にし、その語を付け直させる
    writeFileSync(join(dir, "units.csv"), formatCsv(head, kept));
    execFileSync(process.execPath, [join(import.meta.dirname, "assign-units.mjs"), dir]);
    const after = new Set(rows("units.csv").map((u) => `${u[0]}:${u[3]}`));
    assert.ok(kept.every((u) => after.has(`${u[0]}:${u[3]}`)));
    assert.equal(after.size, units.length + 1); // 見出しの行を含む
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// 単元 1 の先頭の 2 語を繋ぐ行
function sameUnit(type) {
  const [a, b] = buildData().words.filter((w) => w.unit === 1).slice(0, 2);
  return `${a.id},${a.english},${b.id},${b.english},${type}\n`;
}

// まだ使っていない id
const NEXT = Math.max(...buildData().words.map((w) => w.id)) + 1;

// 1 か所だけ壊したデータで、狙った検査が落ちることを確かめる
const broken = [
  ["単語の重複 (大文字違い)", "words", (s) => s + `${NEXT},Abandon\n`, /words\.csv \d+ 行目: UNIQUE/],
  ["id の重複", "words", (s) => s + "1,newword\n", /UNIQUE/],
  ["数字でない id", "words", (s) => s + "5x,newword\n", /words\.csv \d+ 行目/],
  ["空の単語", "words", (s) => s + `${NEXT},\n`, /CHECK/],
  ["存在しない単語の意味", "senses", (s) => s + "9999,1,noun,訳,,Ex.,例。\n", /FOREIGN KEY/],
  ["空の和訳", "senses", (s) => s.replace("能力,", ","), /senses\.csv 3 行目: CHECK/],
  ["列の過不足", "senses", (s) => s + "1,2,訳\n", /列が 3 個/],
  ["意味の無い単語", "words", (s) => s + `${NEXT},newword\n`, /意味が 1 つも無い/],
  ["意味の番号が飛ぶ", "senses", (s) => s + "1,5,verb,訳,,Ex.,例。\n", /意味の no が 1 からの連番でない/],
  ["6 つ目の意味", "senses", (s) => s + "1,6,verb,訳,,Ex.,例。\n", /CHECK/],
  ["1 つ目の意味が別の語", "senses", (s) => s.replace(/(\n1,1,verb,[^\n]*?,),He/, "$1別の語,He"), /CHECK/],
  ["中心があるのに、広がり方が無い", "cores", (s) => s + "1,abandon,置いて行く\n", /広がり方の無い意味/],
  ["中心が無いのに、広がり方がある", "cores", (s) => s.replace(/\n\d+,run,[^\n]*/, ""), /中心のイメージが無いのに/],
  ["仲間に入っていない単語", "group_words", (s) => s.replace(/\n\d+,\d+,1,abandon,[^\n]*/g, ""), /仲間に入っていない/],
  ["仲間の番号が飛ぶ", "group_words", (s) => s.replace(/\n1,1,/, "\n1,99,"), /仲間の no/],
  ["決めていない種類の仲間", "word_groups", (s) => s.replace(",similar,", ",似た意味,"), /CHECK/],
  ["端の言葉が無い、程度の順", "word_groups", (s) => s.replace(/(,scale,[^,\n]*,)[^,\n]*,/, "$1,"), /CHECK/],
  ["違いの書かれていない似た語", "group_words", (s) => s.replace(/(,1,abandon,1),[^\n]*/, "$1,"), /意味合いが書かれていない/],
  ["同じ仲間に、同じ意味合い", "group_words", (s) => s.replace(/(\n\d+,1,\d+,[^,\n]*,\d,)([^,\n]+)(\n\d+,2,\d+,[^,\n]*,\d,)[^\n]+/, "$1$2$3$2"), /同じ意味合いが 2 つ/],
  ["無い意味を指す仲間", "group_words", (s) => s.replace(",1,abandon,1,", ",1,abandon,5,"), /番号の意味が無い/],
  ["仲間の id と単語の食い違い", "group_words", (s) => s.replace(",1,abandon,", ",1,ability,"), /食い違い/],
  ["違いを書いた仲間に、一緒にいない似た語", "links", (s) => s + "1,abandon,2,ability,synonym\n", /一緒にいない/],
  ["やめた id の再利用", "aliases", (s) => s + "1,2\n", /やめた id/],
  ["見出しの違い", "words", (s) => s.replace("id,word", "id,english"), /見出し/],
  ["閉じていない引用符", "words", (s) => s + `${NEXT},"newword\n`, /words\.csv: \d+ 行目: 引用符/],
  ["閉じた引用符の後ろの文字", "senses", (s) => s.replace("能力,", '"能力"x,'), /閉じた引用符/],
  ["全角空白だけの和訳", "senses", (s) => s.replace("能力,", "\u3000,"), /前後の空白/],
  ["改行しない空白の付いた重複", "words", (s) => s + `${NEXT},\u00a0abandon\n`, /前後の空白/],
  ["消した単語の読み替え忘れ", "words", (s) => s + `${NEXT + 1},newword\n`, /aliases\.csv にも無い/, `${NEXT + 1},1,noun,訳,,Ex.,例。\n`],
  ["決めていない品詞", "senses", (s) => s.replace("2,1,noun,", "2,1,名詞,"), /CHECK/],
  ["存在しない単語への繋がり", "links", (s) => s + "1,abandon,9999,x,synonym\n", /FOREIGN KEY/],
  ["逆向きの繋がり", "links", (s) => s + "9,adequate,1,abandon,antonym\n", /CHECK/],
  ["繋がりの id と単語の食い違い", "links", (s) => s + "1,ability,9,adequate,antonym\n", /食い違い/],
  ["同じ単元の類義語", "links", (s) => s + sameUnit("synonym"), /同じ単元/],
  ["同じ単元の綴りの似た語", "links", (s) => s + sameUnit("confusable"), /同じ単元/],
  ["似た意味で反対の意味の組", "links", (s) => s.replace(/\n([^\n]*),synonym\n/, "\n$1,synonym\n$1,antonym\n"), /両方になっている/],
  ["1 つの単元に 2 つのレベル", "units", (s) => s.replace(/\n(\d+),A2,2,/, "\n$1,B1,2,"), /レベルが 2 つ/],
  ["単元の抜け", "units", (s) => s.replace(/\n[^\n]*,abandon\n/, "\n"), /単元に入っていない/],
  ["決めていないレベル", "lists", (s) => s.replace(",B1\n", ",B9\n"), /CHECK/],
  ["無い部品", "word_parts", (s) => s + "1,abandon,9,zzz\n", /FOREIGN KEY/],
  ["同じ部品が 2 回", "word_parts", (s) => s + "3,absorb,2,ab-\n", /UNIQUE/],
  ["部品の番号が飛ぶ", "word_parts", (s) => s + "3,absorb,3,ad-\n", /部品の no/],
  ["語源の無い語を分ける例外", "word_splits", (s) => s + "9999,x,0\n", /FOREIGN KEY/],
  ["分ける例外の、id と単語の食い違い", "word_splits", (s) => s.replace(/,disorder,/, ",order,"), /食い違い/],
  ["使われない部品", "parts", (s) => s + "zzz,zzz,root,無い\n", /使われていない部品/],
  ["決めていない道筋", "etymology", (s) => s.replace(",古英語,", ",英語,"), /CHECK/],
  ["発音記号を 2 つ並べた", "pronunciations", (s) => s.replace("/əˈbændən/", "\"/əˈbændən/, /x/\""), /CHECK/],
  ["斜線で囲まない発音記号", "pronunciations", (s) => s.replace("/əˈbændən/", "əˈbændən"), /CHECK/],
  ["使わない発音の記号 (のばす印)", "pronunciations", (s) => s.replace("/əˈbændən/", "/əˈbæːndən/"), /CHECK/],
  ["発音記号の無い単語", "pronunciations", (s) => s.replace("\n1,abandon,,/əˈbændən/", ""), /発音記号の無い単語/],
  ["その品詞の意味が無い発音記号", "pronunciations", (s) => s + "1,abandon,noun,/ˈæbəndən/\n", /その品詞の意味が無い/],
  ["最初に出す意味と同じ品詞の、別の発音記号", "pronunciations", (s) => s + "1,abandon,verb,/ˈæbəndən/\n", /品詞か読みが同じ/],
  ["最初に出す読みと同じ、品詞ごとの発音記号", "pronunciations", (s) => s.replace("record,noun,/ˈɹɛkɚd/", "record,noun,/ɹɪˈkɔɹd/"), /品詞か読みが同じ/],
  ["別の単語の id を書いた道すじの単語", "path_words", (s) => s.replace(/,node,/, ",nodes,"), /食い違い/],
  ["輪になった文法の順番", "grammar_needs", (s) => s + "30,31,逆向き\n", /輪になっています/],
  ["あとの段階を先に求める文法", "grammar_needs", (s) => s + "31,7,逆向き\n", /あとの学校段階/],
  ["つなげても例文にならない部品", "grammar_parts", (s) => s.replace("30,1,2,sing.", "30,1,2,sang."), /例文になりません/],
  ["まだ出ていない文法を使う部品", "grammar_parts", (s) => s.replace("30,1,1,Birds,30", "30,1,1,Birds,32"), /先に要る文法に入っていません/],
  ["例文の無い文法", "grammar_examples", (s) => s.replace(/\n1,\d,[^\n]*/g, ""), /FOREIGN KEY/],
  ["決めていない学校段階", "grammar", (s) => s.replace(",junior\n", ",中学校\n"), /CHECK/],
  ["同じ国の、英語の調査の値が 2 つ", "country_english", (s) => s.replace(/\nJP,[^\n]*/, "$&$&"), /UNIQUE/],
  ["無い国の、英語の調査の値", "country_english", (s) => s.replace(/\nJP,/, "\nZZ,"), /FOREIGN KEY/],
  ["国の記号と国名の食い違い", "country_english", (s) => s.replace(/\nJP,日本,/, "\nJP,フランス,"), /国名が、countries\.csv と違う/],
  ["100% を超える割合", "country_english", (s) => s.replace(/(\nJP,日本,)[\d.]+/, "$1134"), /CHECK/],
  ["出どころの URL が https でない調査", "language_surveys", (s) => s.replace("https://", "http://"), /CHECK/],
  ["だれの割合かが書かれていない調査", "language_surveys", (s) => s.replace(/(\njgss,[^,\n]*,[^,\n]*,[^,\n]*,)[^,\n]*/, "$1"), /CHECK/],
  ["話せるか、読み書きかが決まっていない調査", "language_surveys", (s) => s.replace(/(\njgss,[^,\n]*,[^,\n]*,)speak/, "$1"), /CHECK/],
  ["どの国にも使っていない調査", "language_surveys", (s) => s.replace(/\njgss,([^\n]*)/, "$&\nold,$1"), /どの国にも使っていない調査/],
  ["使わない理由が書かれた、英語でない言語の推計", "country_languages", (s) => s.replace(/(\nJP,ja,[^\n]*),\n/, "$1,doubt\n"), /CHECK/],
  ["その国で出す言語に無い、おもな言語", "countries", (s) => s.replace(/(\nJP,日本,\d+),ja,/, "$1,fr,"), /おもな言語 \(main\)/],
  ["推計だけにあって、調査の値に無い、おもな言語", "countries", (s) => s.replace(/(\nKZ,カザフスタン,\d+),kk,/, "$1,ug,"), /おもな言語 \(main\)/],
  ["割合を書かない、英語の推計", "country_languages", (s) => s.replace(/(\nPH,en,)[\d.]+/, "$10"), /CHECK/],
  ["ほかの言語の調査の表に書いた、英語の値", "country_spoken", (s) => s + "HK,香港,en,50,census-hk\n", /CHECK/],
  ["100% を超える、ほかの言語の割合", "country_spoken", (s) => s.replace(/(\nHK,香港,yue,)[\d.]+/, "$1193"), /CHECK/],
  ["ほかの言語の調査の、国の記号と国名の食い違い", "country_spoken", (s) => s.replace(/\nHK,香港,yue,/, "\nHK,日本,yue,"), /国名が、countries\.csv と違う/],
  ["1 つの国の、ほかの言語に使った 2 つの調査", "country_spoken", (s) => s.replace(/(\nHK,香港,nan,[\d.]+),census-hk/, "$1,census-kz"), /2 つの調査/],
  ["どこにも出てこない言語", "languages", (s) => s + "zzz,無い言語\n", /どこにも出てこない言語/],
  ["母語の人より少ない、話す人の合計", "world_languages", (s) => s.replace(/\nja,(\d+),\d+/, "\nja,$1,1"), /CHECK/],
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
