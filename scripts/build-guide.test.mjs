import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildData } from "./build-data.mjs";
import { REPO } from "../src/data/menu.js";
import { REAL } from "../src/data/overlap.js";
import { EXAMS } from "../src/utils/exams.js";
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
    assert.ok(!/\[\[|\]\]|\[(HW|J|W) /.test(html.replace(/<a class="cite"[^]*?<\/a>/g, "")), c.slug);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
    assert.ok(files.get("sitemap.xml").includes(`/guide/${c.slug}/<`));
  }
});

const broken = [
  ["収録していない単語", (s) => s.replace("[[demand]]", "[[demandx]]"), /収録していません/],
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
