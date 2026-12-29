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
    const written = [...c.body.matchAll(new RegExp(`\\[((?:${Object.keys(guide.sources).join("|")})(?: [\\d-]+)?)\\](?!\\()`, "g"))].map(([, cite]) => cite);
    const numbers = [...text.matchAll(/<a class="cite" href="#s(\d+)" aria-label="出典 (\d+)">(\d+)<\/a>/g)].map(([, ...n]) => n.map(Number));
    assert.ok(written.length > 0 && numbers.every(([a, b, c]) => a === b && b === c), c.slug);
    const order = [...new Set(written)];
    assert.deepEqual(numbers.map(([n]) => order[n - 1]), written, c.slug);
    order.forEach((cite, i) => {
      const [key, page] = cite.split(" ");
      const at = new RegExp(`<dt><a href="([^"]+)">[^<]*</a></dt><dd>(?:(?!</dd>)[^])*<span id="s${i + 1}"><b>${i + 1}</b> ([^<]+)</span>`).exec(list);
      assert.equal(at[1], guide.sources[key].url, `${c.slug} ${cite}`);
      assert.equal(at[2], page ? `${page.replace("-", "〜")} ページ` : key === "W" ? "各語のページ" : "ページ番号なし", `${c.slug} ${cite}`);
    });
  }
});

test("どの章も、疑問の図 → 答え → 図か表のある節 → 学習に使うと → 確かめる 3 問、の順に並ぶ", () => {
  const guide = loadGuide(GUIDE, data);
  const files = renderGuide(guide);
  for (const c of guide.chapters) {
    const [intro, ...sections] = c.html.split("<section");
    const titles = sections.map((s) => /<h2>(.*?)<\/h2>/.exec(s)[1]);
    assert.match(intro, /class="figure[^]*class="answer"/, `${c.slug}: 答えの前の図`);
    assert.equal(c.html.match(/class="answer"/g).length, 1, `${c.slug}: 答えの数`);
    assert.deepEqual(titles.slice(-2), ["学習に使うと", "確かめる"], c.slug);
    sections.slice(0, -2).forEach((s, i) => assert.ok(titles[i] === "三つの注意" || /class="(figure|table-wrap)/.test(s), `${c.slug}「${titles[i]}」: 図か表`));
    assert.equal(sections.at(-1).match(/class="quiz"/g).length, 3, `${c.slug}: 問題の数`);
    const html = files.get(`guide/${c.slug}/index.html`);
    assert.equal(html.match(/<\/div>/g).length, html.match(/<div\b/g).length, `${c.slug}: 枠の開きと閉じ`);
  }
});

test("授業の時間の図は、時間の表の値だけを、長い順に並べる。日本に色を付け、国語は比べる相手として薄く描く", () => {
  const { html } = loadGuide(GUIDE, data).chapters.find((c) => c.slug === "english-classes-around-the-world");
  const charts = [...html.matchAll(/<ul class="chart-bars">([^]*?)<\/ul>/g)].map(([, ul]) =>
    [...ul.matchAll(/<li class="([\w-]+)"><b>(.*?)<\/b><div style="--v:([\d.]+)"><i><\/i><span>([\d.]+) 時間</g)].map(([, cls, name, v, hours]) => ({ cls, name, v: Number(v), hours: Number(hours) })));
  assert.deepEqual(charts.map((rows) => rows.map((r) => `${r.name} ${r.hours} ${r.cls}`)), [
    ["アメリカ 301 c1", "シンガポール 278 c1", "イングランド 273 c1", "国語（参考） 184 is-weak", "日本 26 c2"],
    ["フィリピン 5.2 c1", "シンガポール 4.4 c1", "イギリス 4.3 c1", "アメリカ 4.2 c1", "日本 4 c2", "国語（参考） 3.6 is-weak"],
  ]);
  for (const rows of charts) for (const r of rows) assert.ok(Math.abs(r.v - r.hours / rows[0].hours) < 0.001, `${r.name}: 棒の長さ`);
});

test("章の中の英語には、どこにも言語の印が付いている (読み上げが英語の声になる)", () => {
  for (const c of loadGuide(GUIDE, data).chapters) {
    const inside = []; // 開いている要素ごとに、言語の印の中かどうか。図の絵 (svg) は、日本語の説明 1 つで読まれる
    for (const [, close, tag, attrs, text] of c.html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi)) {
      if (text) assert.ok(inside.at(-1) || !/[a-z]{2,}/.test(text.replace(/&#?\w+;/g, "")), `${c.slug}: 「${text.trim().slice(0, 40)}」の英語を _…_ で囲む`);
      else if (close) inside.pop();
      else if (!/^(input|br|wbr)$/.test(tag) && !attrs.endsWith("/")) inside.push(inside.at(-1) || tag === "svg" || attrs.includes(' lang="'));
    }
    assert.equal(inside.length, 0, c.slug);
  }
});

test("語のリンクには、単語データの 1 つ目の意味が付く。書いてあれば、書いたほうを使う。*…* の文字には印が付く", () => {
  const dir = mkdtempSync(join(tmpdir(), "guide-"));
  try {
    cpSync(GUIDE, dir, { recursive: true });
    const file = join(dir, "02-french-words.md");
    writeFileSync(file, `${readFileSync(file, "utf8")}\n[[money]]/[[money|おかね]]/[[money|]]/[[money]]（書いた意味）/[[money|]] は/[[money|おかね]] は/[[*trans*port|]]/_-ment_/_go_\n`);
    const { html } = loadGuide(dir, data).chapters.find((c) => c.slug === "french-words");
    const link = '<a class="word" lang="en" href="../../?word=money">money</a>';
    assert.ok(html.includes(`${link}（${data.words.find((w) => w.english === "money").japanese.split("、")[0]}）/${link}（おかね）/${link}/${link}（書いた意味）/${link} は/${link}（おかね）は/<a class="word" lang="en" href="../../?word=transport"><i>trans</i>port</a>/<em class="part" lang="en">-ment</em>/<em lang="en">go</em>`));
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

test("部品の並べかえは、つなげて 1 つの語として読み上げる。行ごとに、部品の数は違ってよい", () => {
  const html = draw("並べかえ", `語
trans + port + ation = 分ける
越えて + 運ぶ + こと = 意味
短い語
*im* + port = 中へ
*ex* + port = 外へ`);
  assert.deepEqual([...html.matchAll(/<span class="move-read"[^>]*>(.*?)<\/span>/g)].map(([, t]) => t), ["transportation. ", "越えて運ぶこと。", "import. ", "export. "]);
  assert.deepEqual([...html.matchAll(/class="move-row" style="--n:(\d)"/g)].map(([, n]) => n), ["3", "2"]);
});

test("くらべは、語ごとに言語を付け、*…* の語に、その言葉の色を付ける。組は、見出しに書いた言語を使う", () => {
  const html = draw("くらべ", "英語 | ドイツ語 / de | フランス語 / fr\nwater（水） | *Wasser* | eau\nquestion（質問） | Frage | *question*");
  assert.deepEqual([...html.matchAll(/<th scope="col">(.*?)</g)].map(([, t]) => t), ["英語", "ドイツ語", "フランス語"]);
  assert.deepEqual([...html.matchAll(/<th scope="row"><b lang="en">(.*?)<\/b><small>(.*?)</g)].map(([, ...x]) => x), [["water", "水"], ["question", "質問"]]);
  assert.deepEqual([...html.matchAll(/<td( class="[\w-]+")? lang="(\w+)">(.*?)</g)].map(([, ...x]) => x), [[' class="is-old"', "de", "Wasser"], [undefined, "fr", "eau"], [undefined, "de", "Frage"], [' class="is-french"', "fr", "question"]]);
  assert.match(draw("組", "ラテン語 / la | 英語\n*t*res | 三 | *th*ree"), /<b class="is-latin" lang="la"><i>t<\/i>res<\/b><span>三<\/span><b class="is-old" lang="en"><i>th<\/i>ree<\/b>/);
});

test("札は、*…* の文字に印を付け、**…** は太字にする。意味の中の _…_ には、言語の印が付く", () => {
  const html = draw("札", "例 = *k*nife（ナイフ） | **太い**字（_bold_）");
  assert.match(html, /<dt>例<\/dt><dd><span class="chip"><b lang="en"><i>k<\/i>nife<\/b><small>ナイフ<\/small><\/span><span class="chip"><b><strong>太い<\/strong>字<\/b><small><em>bold<\/em><\/small>/);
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
  ["年表の、逆に書いた年", (s) => s.replace("1300-1350 =", "1350-1300 ="), /「1350-1300」が/],
  ["組の抜け", (s) => s.replace("start | 始める | ", "start | "), /左 \| 意味 \| 右/],
  ["くらべの抜け", (s) => s + "\n```くらべ\n英語 | ドイツ語 / de | フランス語 / fr\nwater（水） | Wasser\n```\n", /1 行目に 3 つの言葉/],
  ["くらべの言語の抜け", (s) => s + "\n```くらべ\n英語 | ドイツ語 | フランス語 / fr\nwater（水） | Wasser | eau\n```\n", /「ドイツ語」は、「ドイツ語 \/ de」のように/],
  ["くらべの、色の無い言葉", (s) => s + "\n```くらべ\n英語 | オランダ語 / nl | フランス語 / fr\nwater（水） | *water* | eau\n```\n", /色の決まっている言葉/],
  ["くらべの、語の途中の印", (s) => s + "\n```くらべ\n英語 | ドイツ語 / de | フランス語 / fr\nwater（水） | *W*asser | eau\n```\n", /語の全体を/],
  ["札の = の抜け", (s) => s + "\n```札\n法律 judge（裁判官）\n```\n", /02-french-words.md: 図の「法律 judge（裁判官）」は、「左 = 右」/],
  ["並べかえの | と + の混ざり", (s) => s + "\n```並べかえ\n語\ntrans + port | s = 今\nex + port | s = 次\n```\n", /\| と \+ が混ざって/],
  ["並べかえの札の数", (s) => s + "\n```並べかえ\n英語\nI | run = 今\nI | run | fast = 次\n```\n", /札の数がそろっていません/],
  ["並べかえの説明の抜け", (s) => s + "\n```並べかえ\n英語\nI | run = 今\nrun | I\n```\n", /右の説明がありません/],
  ["無い出典", (s) => s.replace("[HW 177]", "[ZZ 177]"), /出典 ZZ/],
  ["出典の無い節", (s) => s + "\n## 新しい節\n\n出典の無い話。\n", /「新しい節」の節に出典/],
  ["無い章", (s) => s + "\n[次](../nowhere/)\n", /nowhere/],
  ["章でも国の比較でもないページ", (s) => s + "\n[次](../../words/)\n", /開けません/],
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
  for (const slug of ["approach", "grammar-map", "japanese-learners", "pronunciation", "imagery", "how-many-words", "overlap", "countries", "world-map", "connect", "history", "research"]) {
    const html = files.get(`${slug}/index.html`);
    assert.equal(html.match(/<h1/g).length, 1, slug);
    assert.ok(files.get("sitemap.xml").includes(`/${slug}/<`), slug);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
    for (const [, src] of html.matchAll(/<img src="\.\.\/([^"]+)"/g)) assert.ok(existsSync(join(GUIDE, "../public", src)), src);
  }
  assert.equal(files.get("research/index.html").match(/<i class="on">/g).length, 17);
  const map = files.get("world-map/index.html");
  assert.ok(map.includes('<link rel="stylesheet" href="world.css">'));
  // type="module" で読むと、Safari では CSS より先に動いて、地図の色が抜けることがある
  assert.ok(map.includes('</main>\n<script>import("./map.js")</script>\n</body>') && !map.includes('type="module"'));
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
