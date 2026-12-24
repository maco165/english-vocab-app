import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "./build-data.mjs";
import { REPO } from "../src/data/menu.js";
import { REAL } from "../src/data/overlap.js";
import { EXAMS } from "../src/utils/exams.js";
import { block } from "./blocks.mjs";
import { loadGuide, loadPages, renderGuide } from "./build-guide.mjs";

const GUIDE = join(import.meta.dirname, "../guide");
const data = buildData();

test("どの章も、リンクの行き先・出典・説明文がそろっている", () => {
  const guide = loadGuide(GUIDE, data);
  const files = renderGuide(guide);
  for (const c of guide.chapters) {
    const html = files.get(`guide/${c.slug}/index.html`);
    assert.ok(c.used.size > 0, c.slug);
    assert.ok(html.includes(`og/${c.slug}.png`) && existsSync(join(GUIDE, `../public/og/${c.slug}.png`)), `${c.slug}: 共有用の画像`);
    assert.ok(c.description.length <= 120, `${c.slug}: 説明文 ${c.description.length} 字`);
    assert.ok(!/\[\[|\]\]|\[(HW|J|W) |```/.test(html), `${c.slug}: 書き方の印が残っている`);
    assert.ok(!html.includes("）（"), `${c.slug}: 意味が二重に付いた語`);
    for (const [, f] of html.matchAll(/(?:src|<image href)="\.\.\/\.\.\/([^"]+)"/g)) assert.ok(existsSync(join(GUIDE, "../public", f)), `${c.slug}: 絵 ${f}`);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
    assert.ok(files.get("sitemap.xml").includes(`/guide/${c.slug}/<`));
  }
});

test("本文の出典の番号は、出る順に 1 から付き、章の終わりの同じ番号に、書いたとおりのページがある", () => {
  const guide = loadGuide(GUIDE, data);
  const files = renderGuide(guide);
  for (const c of guide.chapters) {
    const html = files.get(`guide/${c.slug}/index.html`);
    const [text, list] = html.split('<section class="sources">');
    const written = [...c.body.matchAll(/\[((?:HW|J|W|JP|EN[GPC]|US|SGT?|PH|IN|CBSE)(?: [\d-]+)?)\](?!\()/g)].map(([, cite]) => cite);
    const numbers = [...text.matchAll(/<a class="cite" href="#s(\d+)" aria-label="出典 (\d+)">(\d+)<\/a>/g)].map(([, ...n]) => n.map(Number));
    assert.ok(written.length > 0 && numbers.every(([a, b, c]) => a === b && b === c), c.slug);
    const order = [...new Set(written)];
    assert.deepEqual(numbers.map(([n]) => order[n - 1]), written, c.slug);
    order.forEach((cite, i) => {
      const [key, page] = cite.split(" ");
      const at = new RegExp(`<dt><a href="([^"]+)">[^<]*</a></dt><dd>(?:(?!</dd>)[^])*<span id="s${i + 1}"><b>${i + 1}</b> ([^<]+)</span>`).exec(list);
      assert.equal(at[1], guide.sources[key].url, `${c.slug} ${cite}`);
      if (page) assert.equal(at[2], `${page.replace("-", "〜")} ページ`, `${c.slug} ${cite}`);
    });
  }
});

test("語のリンクには、単語データの 1 つ目の意味が付く。書いてあれば、書いたほうを使う", () => {
  const dir = mkdtempSync(join(tmpdir(), "guide-"));
  try {
    cpSync(GUIDE, dir, { recursive: true });
    const file = join(dir, "02-french-words.md");
    writeFileSync(file, `${readFileSync(file, "utf8")}\n[[money]]/[[money|おかね]]/[[money|]]/[[money]]（書いた意味）\n`);
    const { html } = loadGuide(dir, data).chapters.find((c) => c.slug === "french-words");
    const link = '<a class="word" lang="en" href="../../?word=money">money</a>';
    assert.ok(html.includes(`${link}（${data.words.find((w) => w.english === "money").japanese.split("、")[0]}）/${link}（おかね）/${link}/${link}（書いた意味）`));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const draw = (name, text, info = "") => {
  let n = 0;
  return block(name, info, text, { id: () => `t${++n}`, fail: (m) => { throw new Error(m); } });
};

test("並べかえは、同じ語の札が次の並びの場所へ動き、どの並びでも札が重ならない", () => {
  const html = draw("並べかえ", `日本語
だれが: 私は | 何を: 本を | どうする: 読む = 日本語の順番
だれが: 私は | どうする: 読む | 何を: 本を = 動かす
だれが: I | どうする: read | 何を: a book = 英語
席の図
席: だれが | どうする | 何を
 | read |  = はじめ
I | read |  = 足す
I | read | a book = できた`);
  const rows = html.split('class="move-row"').slice(1).map((row) => [...row.matchAll(/<b class="([\w-]+)" style="([^"]*)">(.*?)<\/b>/g)].map(([, role, style, inner]) => ({
    role,
    at: [1, 2, 3].map((k) => (style.includes(`--o${k}:0`) ? null : Number(new RegExp(`--p${k}:(\\d)`).exec(style)[1]))),
    text: inner.replace(/<small>.*?<\/small>/, "").replace(/<[^>]+>/g, " ").trim().split(/ {2,}/),
  })));
  assert.deepEqual(rows[0], [
    { role: "r-who", at: [0, 0, 0], text: ["私は", "I"] },
    { role: "r-what", at: [1, 2, 2], text: ["本を", "a book"] },
    { role: "r-do", at: [2, 1, 1], text: ["読む", "read"] },
  ]);
  assert.deepEqual(rows[1].map((t) => [t.text[0], t.at]), [["read", [1, 1, 1]], ["I", [null, 0, 0]], ["a book", [null, null, 2]]]);
  for (const row of rows) {
    for (const k of [0, 1, 2]) {
      const seen = row.map((t) => t.at[k]).filter((x) => x !== null);
      assert.equal(new Set(seen).size, seen.length);
    }
  }
  // 札の HTML の順番は変わらないので、読み上げの文は、いまの並びの順で書いてある
  assert.deepEqual([...html.matchAll(/<span class="move-read"[^>]*>(.*?)<\/span>/g)].map(([, t]) => t), ["私は本を読む。", "私は読む本を。", "I read a book. ", "read. ", "I read. ", "I read a book. "]);
  // ボタンは、次の並びを選ぶ。最後の並びからは、はじめへ戻る
  assert.deepEqual([...html.matchAll(/<label class="s s(\d)" for="t1-(\d)">([^<]+)</g)].map(([, ...x]) => x), [["1", "2", "次へ"], ["2", "3", "次へ"], ["3", "1", "最初から"]]);
});

test("問題は、選んだ答えの下に、その答えの説明だけが出る形になっている", () => {
  const html = draw("問題", "どちら？\n× あ = ちがう理由\n○ い = 合う理由");
  assert.deepEqual([...html.matchAll(/<div class="is-(right|wrong)"><input type="radio" name="t1" id="(t1-\d)"><label for="(t1-\d)">(.*?)<\/label><div role="status"><p><b>(.).*?<\/b>(.*?)<\/p>/g)].map(([, ...x]) => x), [
    ["wrong", "t1-1", "t1-1", "あ", "×", "ちがう理由"],
    ["right", "t1-2", "t1-2", "い", "○", "合う理由"],
  ]);
  assert.match(readFileSync(join(import.meta.dirname, "../src/guide/chapter.css"), "utf8"), /\.quiz p \{\s+display: none;[^]*\.quiz input:checked ~ div p \{\s+display: block;/);
});

const broken = [
  ["収録していない単語", (s) => s.replace("[[accuse]]", "[[accusex]]"), /収録していません/],
  ["無い図", (s) => s.replace("```札", "```ふだ"), /「ふだ」という図はありません/],
  ["答えの無い問題", (s) => s.replace("○ _Can you help me?_", "× _Can you help me?_"), /「○ 答え = 説明」を 1 つ/],
  ["説明の無い選択肢", (s) => s.replace(/^(× _Can you aid me\?_) = .*$/m, "$1"), /「○ 答え = 説明」を 1 つ/],
  ["年表の外の年", (s) => s.replace("1300-1350 =", "1300-1550 ="), /1000-1500 の外/],
  ["組の抜け", (s) => s.replace("start | 始める | ", "start | "), /左 \| 意味 \| 右/],
  ["並べかえの札の数", (s) => s + "\n```並べかえ\n英語\nI | run = 今\nI | run | fast = 次\n```\n", /札の数がそろっていません/],
  ["並べかえの説明の抜け", (s) => s + "\n```並べかえ\n英語\nI | run = 今\nrun | I\n```\n", /右の説明がありません/],
  ["無い出典", (s) => s.replace("[HW 177]", "[ZZ 177]"), /出典 ZZ/],
  ["出典の無い節", (s) => s + "\n## 新しい節\n\n出典の無い話。\n", /「新しい節」の節に出典/],
  ["無い章", (s) => s + "\n[次](../nowhere/)\n", /nowhere/],
  ["末尾の / が無いリンク", (s) => s + "\n[次](../word-parts)\n", /開けません/],
  ["範囲の外のページ", (s) => s.replace("[HW 177]", "[HW 9999]"), /9999 ページはありません/],
  ["効いていない太字", (s) => s + "\nこれは**「太字」**です。\n", /記号が/],
  ["日付でない更新日", (s) => s.replace(/^updated: .*$/m, "updated: きのう"), /YYYY-MM-DD/],
  ["無い文法", (s) => s.replace("grammar: []", "grammar: [999]"), /文法 999/],
  ["説明の抜け", (s) => s.replace(/^description: .*\n/m, ""), /description/],
];
for (const [name, mutate, expected] of broken) {
  test(`壊すと落ちる: ${name}`, () => {
    const dir = mkdtempSync(join(tmpdir(), "guide-"));
    try {
      cpSync(GUIDE, dir, { recursive: true });
      const file = join(dir, "02-french-words.md");
      const before = readFileSync(file, "utf8");
      const after = mutate(before);
      assert.notEqual(after, before);
      writeFileSync(file, after);
      assert.throws(() => loadGuide(dir, data), expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("歴史と研究のページは、つなぎ先・画像・目次の行き先がそろっている", () => {
  const files = renderGuide(loadGuide(GUIDE, data));
  for (const slug of ["approach", "grammar-map", "japanese-learners", "pronunciation", "imagery", "how-many-words", "overlap", "countries", "connect", "history", "research"]) {
    const html = files.get(`${slug}/index.html`);
    assert.equal(html.match(/<h1/g).length, 1, slug);
    assert.ok(files.get("sitemap.xml").includes(`/${slug}/<`), slug);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
    for (const [, src] of html.matchAll(/<img src="\.\.\/([^"]+)"/g)) assert.ok(existsSync(join(GUIDE, "../public", src)), src);
  }
  assert.equal(files.get("research/index.html").match(/<i class="on">/g).length, 17);
});

test("読み物の目次にすべてのページと章が並び、どのページからも目次へ戻れる", () => {
  const files = renderGuide(loadGuide(GUIDE, data));
  const paths = [...files.keys()].filter((p) => p.endsWith("/index.html")).map((p) => p.replace("index.html", ""));
  const linked = [...files.get("guide/index.html").matchAll(/<li><a class="fact-card" href="([^"]+)"/g)].map(([, href]) => join("guide", href));
  assert.deepEqual(linked.sort(), paths.filter((p) => p !== "guide/").sort());
  for (const path of paths) {
    const html = files.get(`${path}index.html`);
    const lit = [...html.matchAll(/<a href="([^"]*)" aria-current="page">([^<]*)</g)];
    assert.deepEqual(lit.map(([, , label]) => label), ["読み物"], path);
    if (path !== "guide/") assert.ok([...html.matchAll(/href="(\.\.\/[^"]*)"/g)].filter(([, href]) => join(path, href) === "guide/").length >= 2, `${path}: 目次へ戻るリンク`);
  }
});

test("アプリにも、どの読み物のページにも、上の帯に同じ行き先の GitHub のボタンが 1 つある", () => {
  const app = readFileSync(join(import.meta.dirname, "../src/App.jsx"), "utf8");
  assert.match(app, /className="repo-link"\s+href=\{REPO\}/);
  for (const [path, html] of renderGuide(loadGuide(GUIDE, data))) {
    if (!path.endsWith(".html")) continue;
    const header = html.slice(html.indexOf('<header class="site-header">'), html.indexOf("</header>"));
    const links = [...header.matchAll(/<a class="repo-link" href="([^"]*)"[^>]* aria-label="GitHub[^"]*"/g)].map(([, href]) => href);
    assert.deepEqual(links, [REPO], path);
  }
});

test("「この語だけを覚える」は、学校・TOEIC・TOEFL のどれにも入る語だけを目標にする", () => {
  const files = renderGuide(loadGuide(GUIDE, data));
  const goals = [...files].flatMap(([path, html]) => [...html.matchAll(/\?goal=([\w-]*)/g)].map(([, goal]) => [path, goal]));
  assert.deepEqual(goals, [["overlap/index.html", "core"]]);
  const core = data.words.filter((w) => ["A1", "A2", "B1"].includes(w.cefr) && (w.toeic || w.basic) && (w.toefl || w.basic));
  assert.deepEqual(data.words.filter(EXAMS.core.learn).map((w) => w.english), core.map((w) => w.english));
  assert.ok(files.get("overlap/index.html").includes(`単語カードでは ${core.length.toLocaleString("en-US")} 語`));
  assert.ok(EXAMS.core.note.includes(`約 ${Math.round(REAL[0].center)}%`), REAL[0].name);
});

test("目次に無いページや、ページの無い札があれば止める", () => {
  const guide = loadGuide(GUIDE, data);
  const pages = [...guide.extra, ...loadPages()];
  assert.throws(() => renderGuide(guide, [...pages, { ...pages[0], slug: "new-page" }]), /new-page がありません/);
  assert.throws(() => renderGuide(guide, pages.slice(1)), /approach というページはありません/);
});

test("知らない印が残っているページは止める", () => {
  const dir = mkdtempSync(join(tmpdir(), "pages-"));
  cpSync(join(GUIDE, "../pages"), dir, { recursive: true });
  const file = join(dir, "history.html");
  writeFileSync(file, readFileSync(file, "utf8").replace("{arrow}", "{arow}"));
  assert.throws(() => loadPages(dir), /\{arow\} という印/);
});
