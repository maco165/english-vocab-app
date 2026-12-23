// guide/*.md と pages/*.html から、1 つずつ URL を持つ静的なページと sitemap.xml を public/ に作る。
// 本文で使う書き方: [[demand]] は単語へのリンク、[HW 205] は出典と印刷ページ、_ask_ は英語の語、{図 名前} は figures.mjs の図。
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import { isFocus, perHundred } from "../src/data/focus.js";
import { EFFECTS, GRAMMAR_FIT, NO_VERB, REAL, REGIONS, STUDY_METHODS } from "../src/data/overlap.js";
import { USAGE } from "../src/data/usage.js";
import { COMPARE, NOTES, ROLE_LABEL } from "../src/data/compare.js";
import { COVERAGE, KNOWN, LEVEL_SIZE, LEVELS } from "../src/data/coverage.js";
import { CORES, IMAGE_USES } from "../src/data/images.js";
import { mouth, MOUTH_BOX } from "../src/data/mouths.js";
import { CONTRASTS, SOUND_STEPS } from "../src/data/sounds.js";
import { MAP_STAGES, ROLES, shortTitle } from "../src/data/grammarRoles.js";
import { FRAME, GROUPS, METHODS, PATHS } from "../src/data/paths.js";
import { aiLinks, pagePrompt } from "../src/utils/askAi.js";
import { buildData } from "./build-data.mjs";
import { bars, key, lines, pairs, stack, track } from "./charts.mjs";
import { FIGURES, gradeStep } from "./figures.mjs";

const ROOT = join(import.meta.dirname, "..");
const SITE = "https://maco165.github.io/english-vocab-app/";
const NAV = [["", "クイズ"], ["?page=review", "復習"], ["?page=words", "単語"], ["?page=grammar", "文法"], ["guide/", "ガイド"]];

const esc = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function readFront(file, text, keys) {
  const m = /^---\n([^]*?)\n---\n([^]*)$/.exec(text);
  if (!m) throw new Error(`${file}: 先頭の --- で囲んだ見出しがありません`);
  const meta = Object.fromEntries(m[1].split("\n").map((l) => l.split(/:\s*(.*)/s).slice(0, 2)));
  for (const key of keys) {
    if (!meta[key]) throw new Error(`${file}: ${key} がありません`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.updated)) throw new Error(`${file}: updated は YYYY-MM-DD で書きます`);
  return { ...meta, body: m[2] };
}

function readChapter(file, text) {
  const meta = readFront(file, text, ["title", "question", "description", "updated", "grammar"]);
  return { ...meta, file, grammar: JSON.parse(meta.grammar), slug: file.replace(/^\d+-|\.md$/g, "") };
}

// ページをまたいで決まるもの (本文の誤りもここで見つける)
export function loadGuide(dir = join(ROOT, "guide"), data = buildData()) {
  const sources = JSON.parse(readFileSync(join(dir, "sources.json"), "utf8"));
  const words = new Map(data.words.map((w) => [w.english.toLowerCase(), w]));
  const grammar = new Map(data.grammar.map((g) => [g.id, g]));
  const chapters = readdirSync(dir).filter((f) => f.endsWith(".md")).sort()
    .map((f) => readChapter(f, readFileSync(join(dir, f), "utf8")));
  const slugs = new Set(chapters.map((c) => c.slug));

  for (const c of chapters) {
    const fail = (message) => {
      throw new Error(`${c.file}: ${message}`);
    };
    // トップの絵は guide/art/<章>.svg、共有用の画像は scripts/render-og.cjs で作る
    const art = join(dir, "art", `${c.slug}.svg`);
    if (!existsSync(art)) fail(`トップの絵 art/${c.slug}.svg がありません`);
    c.art = readFileSync(art, "utf8").trim();
    c.used = new Set();
    c.words = new Set();
    for (const id of c.grammar) if (!grammar.has(id)) fail(`文法 ${id} はありません`);
    c.grammar = c.grammar.map((id) => grammar.get(id));
    for (const [, to] of c.body.matchAll(/\]\(([^)]*)\)/g)) {
      if (!slugs.has(/^\.\.\/([^/]+)\/$/.exec(to)?.[1])) fail(`リンク ${to} は開けません (章へは ../章の名前/ と書く)`);
    }

    // 事実を述べる節には、出典が 1 つ以上要る。助言の節と、まとめて末尾に出典を書く部品の表の節は除く
    for (const part of c.body.split(/^## /m).slice(1)) {
      const title = part.split("\n")[0];
      if (!/^(学習に使うと|頭:|根:|尾:|三つの注意)/.test(title) && !/\[[A-Z]+ [\d-]+\]/.test(part)) {
        fail(`「${title}」の節に出典がありません`);
      }
    }
    const md = c.body
      .replace(/\[\[([^\]]+)\]\]/g, (_, w) => {
        const word = words.get(w.toLowerCase());
        if (!word) fail(`単語 ${w} は収録していません`);
        c.words.add(word.id);
        return `<a class="word" lang="en" href="../../?word=${encodeURIComponent(word.english)}">${esc(word.english)}</a>`;
      })
      .replace(/ ?\[([A-Z]+)(?: ([\d-]+))?\](?!\()/g, (_, key, page) => {
        if (!sources[key]) fail(`出典 ${key} はありません`);
        if (page && page.split("-").some((n) => n < 1 || n > sources[key].pages)) fail(`出典 ${key} に ${page} ページはありません`);
        c.used.add(key);
        return `<a class="cite" href="#source-${key}">[${key}${page ? ` p.${page}` : ""}]</a>`;
      });
    c.html = marked.parse(md.replace(/^\{図 (.+)\}$/gm, (_, name) => {
      if (!FIGURES[name]) fail(`図 ${name} はありません`);
      return `<div class="figure">${FIGURES[name](c.body, c.updated)}</div>`;
    }))
      .replace(/<td>(年長|小\d|中\d|中学)<\/td>/g, (_, g) => `<td class="g${gradeStep(g)}">${g}</td>`)
      .replaceAll("<em>", '<em lang="en">')
      .replaceAll("<table>", '<div class="table-wrap" tabindex="0" role="region" aria-label="表"><table>')
      .replaceAll("</table>", "</table></div>");
    // かぎ括弧が太字の端にあると Markdown が太字と見なさず、記号のまま出る
    if (/\*\*|(^|[^\w])_\w/.test(c.html.replace(/<[^>]*>/g, ""))) fail("太字か斜体の記号が、本文にそのまま残っています");
  }
  for (const p of PATHS) {
    for (const id of p.grammar) if (!grammar.has(id)) throw new Error(`paths.js の ${p.key}: 文法 ${id} はありません`);
  }
  return { chapters, sources, extra: [{ ...APPROACH, html: approachPage(grammar) }, { ...GRAMMAR_MAP, html: grammarMapPage(grammar) }, { ...JAPANESE, html: japanesePage(grammar) }, { ...SOUNDS, html: soundsPage() }, { ...IMAGERY, html: imageryPage() }, { ...HOW_MANY, html: howManyPage() }, { ...OVERLAP, html: overlapPage(grammar) }] };
}

// 学び方の枠組みと 4 つの道すじのページ。中身は src/data/paths.js (アプリの道すじの画面と共通)
const APPROACH = {
  slug: "approach",
  title: "理由から始める、英語の学び方",
  description: "技術の文書やログを読む、試験に受かる、海外の人と話す、話せる人に憧れる。理由ごとに、何から覚えて、どう練習するかを、研究と実際の英文のデータをもとに説明します。",
  updated: "2026-12-23",
};

// 高いほうを目立たせる。2 本ずつの組で比べる
const methodChart = ({ name, unit = "", rows, max = 100 }) => `${name ? `<p>${name}</p>` : ""}${bars(rows.map(([label, value], i) => ({ name: label, value, text: value.toFixed(unit ? 0 : 2) + unit, weak: value < rows[i ^ 1][1] })), max)}`;

function approachPage(grammar) {
  const path = (p) => `<section class="story-part">
<h2 id="${p.key}"><span class="story-when">${GROUPS.find((g) => g.aim === p.aim).label}</span>${esc(p.label)}</h2>
<p class="fact-text">${esc(p.lead)}</p>
<div class="fact-pair">
<div class="fact-card">
<span class="fact-tag">どう学ぶか</span>
<ol class="approach-steps">
${p.steps.map((s) => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p><a href="${esc(s.url)}">${esc(s.source)}</a></li>`).join("\n")}
</ol>
</div>
<div class="fact-card is-example">
<span class="fact-tag">学習のタネ</span>
${p.seeds.slice(0, 3).map((s) => `<div class="approach-seed"><p lang="en">${esc(s.en)}</p><p>${esc(s.ja)}</p><p>${esc(s.point)}</p><p><b>試す</b> ${esc(s.action)}</p></div>`).join("\n")}
${p.grammar.length === 0 ? "" : `<p class="fact-note">先にやる文法: ${p.grammar.map((id) => `<a href="../?grammar=${id}">${esc(grammar.get(id).title.replace(/\s*\([^()]*\)$/, ""))}</a>`).join("、")}</p>`}
</div>
</div>
</section>`;
  return `<section class="story-head">
<a class="story-back" href="../">トップに戻る</a>
<h1>${APPROACH.title}</h1>
<p>全部をやろうとすると、続きません。理由を 1 つ決めて、要るものから始めます。</p>
</section>
<section class="story-part">
<h2>5 つの順番</h2>
<ol class="frame">
${FRAME.map((f) => `<li><b>${f.name}</b><p>${f.text}</p></li>`).join("\n")}
</ol>
<p class="fact-sub">この順番は、当サイトが研究の結果を組み合わせて作った考え方です。順番そのものの効果を確かめた研究ではありません。</p>
</section>
<section class="story-part">
<h2 id="no-silver-bullet">どれか 1 つで足りる方法は、ない。</h2>
<div class="fact-card">
<ul class="methods">
${METHODS.map((m) => `<li><b>${m.name}</b><p><strong>効いた所</strong> ${m.good}</p><p><strong>足りない所</strong> ${m.but}</p>${m.chart ? methodChart(m.chart) : ""}<a href="${m.url}">${m.source}</a></li>`).join("\n")}
</ul>
</div>
<p class="fact-so"><b>だから</b> 1 つの方法に賭けず、目的に合わせて組み合わせます。合わない方法は、やめて大丈夫です。</p>
</section>
${PATHS.map(path).join("\n")}
<section class="story-actions"><a class="cta" href="../?page=path">理由を選んで始める${arrow}</a><a class="cta is-sub" href="../research/">ほかの研究の結果を見る${arrow}</a></section>`;
}

// 文法の地図のページ。中身は data/grammar*.csv (アプリの地図と共通)
const GRAMMAR_MAP = {
  slug: "grammar-map",
  title: "英文法を学ぶ順番の地図",
  description: "英文法 58 項目を、学ぶ順番に並べた地図です。例文を部品に分けて、どこでどの文法が使われているかを見せ、分からないときに戻る場所も示します。",
  updated: "2026-12-23",
};

function grammarMapPage(grammar) {
  const link = (id) => `<a href="#g${id}">${esc(shortTitle(grammar.get(id)))}</a>`;
  const item = (g) => `<article class="fact-card" id="g${g.id}">
<h3>${esc(shortTitle(g))} <small>${ROLES[g.role].label}</small></h3>
<p class="fact-text">${esc(g.explanation)}</p>
<ul class="parts">
${g.parts.map((p) => `<li${p.uses === g.id ? ' class="is-self"' : ""}><b lang="en">${esc(p.en)}</b><span>${esc(p.note)}</span></li>`).join("\n")}
</ul>
<p class="fact-sub">${esc(g.examples[g.partsExample].ja)}</p>
<p class="fact-note">${g.needs.length > 0 ? `分からないときは、少し前へ: ${g.needs.map((n) => link(n.id)).join("、")}<br>` : ""}<a href="../?grammar=${g.id}">例文を並べて確かめる</a></p>
</article>`;
  const all = [...grammar.values()];
  return `<section class="story-head">
<a class="story-back" href="../">トップに戻る</a>
<h1>${GRAMMAR_MAP.title}</h1>
<p>上から下へ進みます。例文を部品に分け、色の付いた所がその項目の文法です。分からないときは、1 つ前へ戻ってください。</p>
</section>
<section class="story-part">
<h2>文法は、この 7 つの組み合わせ</h2>
<ol class="frame">
${Object.entries(ROLES).map(([key, r]) => `<li><b>${r.label}</b><p>${all.filter((g) => g.role === Number(key)).map(shortTitle).map(esc).join("、")}</p></li>`).join("\n")}
</ol>
</section>
${MAP_STAGES.map(([stage, label]) => `<section class="story-part">
<h2>${label}</h2>
<div class="fact-pair">
${all.filter((g) => g.stage === stage).map(item).join("\n")}
</div>
</section>`).join("\n")}
<p class="fact-sub">段階は学習指導要領に、前後の関係は「この形を使うのに要るか」で当サイトが決めたものです。覚えやすい順は母語でも変わることが分かっています（<a href="https://doi.org/10.1111/j.1467-9922.2009.00524.x">Luk と Shirai (2009)</a>。要旨で確認）。</p>
<section class="story-actions"><a class="cta" href="../?page=grammar">地図で、できた所を塗っていく${arrow}</a></section>`;
}

const dots = (n, all = 100) =>
  `<div class="dots" role="img" aria-label="${all} 文のうち約 ${n} 文">${'<i class="on"></i>'.repeat(n)}${"<i></i>".repeat(all - n)}</div>`;

const story = (head, lead, body, actions) => `<section class="story-head">
<a class="story-back" href="../">トップに戻る</a>
<h1>${head}</h1>
<p>${lead}</p>
</section>
${body}
<section class="story-actions">${actions}</section>`;

// 日本語を話す人がつまずきやすい所。中身は src/data/compare.js
const JAPANESE = {
  slug: "japanese-learners",
  title: "日本人が英語でつまずきやすい所",
  description: "語順、前置詞、後ろからの説明、主語、疑問詞、冠詞、カタカナ語。日本語・韓国語・トルコ語・中国語・スペイン語・英語を並べて、日本語と英語のどこが違うのかを図で見せます。",
  updated: "2026-12-23",
};

function japanesePage(grammar) {
  const practice = (id) => (id ? `<a href="../?grammar=${id}">${esc(shortTitle(grammar.get(id)))}を練習する</a>` : "");
  const compare = (c) => `<section class="story-part">
<h2 id="${c.id}">${c.title}</h2>
<div class="fact-card">
<p class="fact-text">${esc(c.lead)}</p>
<p class="order-key">${[...new Set(c.rows.flatMap((r) => r.parts.map((p) => p[0])))].map((k) => `<span class="o-${k}">${ROLE_LABEL[k]}</span>`).join("")}</p>
<table class="orders">
<tbody>
${c.rows.map((r) => `<tr${["ja", "en"].includes(r.code) ? ' class="is-main"' : ""}><th scope="row">${r.lang}</th><td lang="${r.code}">${r.parts.map(([k, t]) => `<span class="o-${k}">${esc(t)}</span>`).join(" ")}</td></tr>`).join("\n")}
</tbody>
</table>
${c.note ? `<p class="fact-sub">${esc(c.note)}</p>` : ""}
<p class="fact-text">${esc(c.world)} <a class="cite" href="https://wals.info/feature/${c.feature}">[WALS ${c.feature}]</a></p>
</div>
<p class="fact-so"><b>だから</b> ${esc(c.tip)} ${practice(c.grammar)}</p>
</section>`;
  const note = (n) => `<section class="story-part">
<h2 id="${n.id}">${n.title}</h2>
<div class="fact-card"><p class="fact-text">${esc(n.text)}</p><p class="fact-note"><a href="${n.url}">${esc(n.source)}</a></p></div>
<p class="fact-so"><b>だから</b> ${esc(n.tip)} ${practice(n.grammar)}</p>
</section>`;
  return story(JAPANESE.title, "英語が難しいのは、才能の問題ではありません。日本語と英語で、逆になっている所があるからです。どこが逆かを知ると、直す所が見えます。",
    `${COMPARE.map(compare).join("\n")}
${NOTES.map(note).join("\n")}
<section class="story-part">
<h2 id="how">日本語を、英語の順に並べてみる。</h2>
<div class="fact-card"><p class="fact-text">「私は、する、テニスを」のように、日本語を英語の順に並べてから英語にする練習があります。日本の大学生 28 人が 15 週続けた研究では、成績が上の組は、言える文が増えました。下の組では、はっきりした変化がありませんでした。練習しなかった人との比べは、要旨には書かれていません。</p><p class="fact-note"><a href="https://doi.org/10.34388/1157.00002130">Nakayama (2020)。要旨で確認</a></p></div>
<p class="fact-so"><b>だから</b> 文法のページの「並べて確かめる」で、日本語を見ながら英語の順に語を並べます。</p>
</section>
<p class="fact-sub">言語の数は <a href="https://wals.info/">WALS Online</a>（Dryer と Haspelmath 編、CC BY 4.0）のデータを、当サイトで数えたものです。ほかの言語の例文は、ふつうの言い方を 1 つずつ選びました。言い方はほかにもあります。</p>`,
    `<a class="cta" href="../?page=grammar">文法の地図へ${arrow}</a><a class="cta is-sub" href="../pronunciation/">発音の進め方を読む${arrow}</a>`);
}

// 発音の進め方。中身は src/data/sounds.js (アプリの聞き分けの画面と共通)
const SOUNDS = {
  slug: "pronunciation",
  title: "英語の発音は、どう進める？",
  description: "目標は、なまりを消すことではなく通じること。日本語を話す人が先に直すとよい音、聞き分けの練習、口の形、機械に聞き取らせる練習を、論文をもとに順番で説明します。",
  updated: "2026-12-23",
};

const mouthSvg = (key) =>
  `<svg viewBox="${MOUTH_BOX}" aria-hidden="true">${mouth(key).map((p) => `<path class="m-${p.kind}" d="${p.d}" transform="translate(${p.x} ${p.y})"/>`).join("")}</svg>`;
const soundsPage = () => story(SOUNDS.title, "全部の音を直そうとすると、続きません。研究をもとに、効きやすい順に並べました。",
  `<section class="story-part">
<h2>進め方は、この順番。</h2>
<ol class="sound-steps">
${SOUND_STEPS.map((s) => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p><a href="${s.url}">${esc(s.source)}</a></li>`).join("\n")}
</ol>
<p class="fact-sub">並べた順番は、当サイトが研究の結果を組み合わせたものです。順番そのものを確かめた研究ではありません。</p>
</section>
<section class="story-part">
<h2>先に練習する、5 つの音。</h2>
<p class="mouth-key"><span>触れる所</span><span class="is-air">息の通り道・口の開き</span></p>
<div class="fact-pair">
${CONTRASTS.map((c) => `<div class="fact-card"><h3>${esc(c.label)}</h3><div class="mouths">${c.how.map((h, i) => `<figure>${mouthSvg(c.mouths[i])}<figcaption>${esc(h)}</figcaption></figure>`).join("")}</div><p class="sound-pairs" lang="en">${c.pairs.slice(0, 4).map(([a, b]) => `<span>${a} / ${b}</span>`).join("")}</p></div>`).join("\n")}
</div>
<p class="fact-sub">口を横から見た図です。左が唇、右がのど。形が分かるように、当サイトが簡単に描きました。</p>
<p class="fact-so"><b>だから</b> アプリで、どちらに聞こえたかを選ぶ練習ができます。声は端末の読み上げで、選べる声の中から変えて出します。</p>
</section>`,
  `<a class="cta" href="../?page=sounds">聞き分けを練習する${arrow}</a><a class="cta is-sub" href="../japanese-learners/">つまずきやすい所を読む${arrow}</a>`);

// イメージの使い方。中身は src/data/images.js
const IMAGERY = {
  slug: "imagery",
  title: "英語は、どうイメージするとよい？",
  description: "in・on・at・to・for などの前置詞の中心のイメージを図で見せます。絵・由来・身ぶり・使っている自分の姿を、いつ使うと効くのかを、論文をもとに説明します。",
  updated: "2026-12-23",
};

const imageryPage = () => story(IMAGERY.title, "日本語の訳を 1 つずつ当てるより、図や場面で持つほうが楽な所があります。ただし、何でも絵にすればよいわけではありません。",
  `<section class="story-part">
<h2>前置詞は、1 つの図から広がる。</h2>
<div class="cores">
${CORES.map((c) => `<div class="fact-card"><svg viewBox="0 0 100 80" role="img" aria-label="${c.word}: ${c.core}">${c.svg}</svg><b lang="en">${c.word}</b><strong>${c.core}</strong><p lang="en">${c.ex}</p></div>`).join("\n")}
</div>
<p class="fact-sub">図は、よく使われる説明をもとに当サイトが描いたものです。例外もあるので、迷ったら例文ごと覚えてください。</p>
</section>
<section class="story-part">
<h2>イメージは、使い分ける。</h2>
<ol class="sound-steps">
${IMAGE_USES.map((s) => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p><a href="${s.url}">${esc(s.source)}</a></li>`).join("\n")}
</ol>
</section>
<section class="story-part">
<h2>こじつけの語呂合わせは、主役にしない。</h2>
<div class="fact-card"><p class="fact-text">音の似た日本語と絵を結びつける覚え方 (キーワード法) は有名です。しかし中国の大学生 121 人の実験では、訳を書くテストで、語の部品で覚える方法や、自分なりの覚え方に負けました。</p><p class="fact-note"><a href="https://doi.org/10.1177/1362168814541734">Wei (2014)。要旨で確認</a></p></div>
<p class="fact-so"><b>だから</b> イメージは入口に使い、覚えるのは、間を空けたクイズに任せます。</p>
</section>`,
  `<a class="cta" href="../?page=path">理由を選んで始める${arrow}</a><a class="cta is-sub" href="../japanese-learners/">つまずきやすい所を読む${arrow}</a>`);

// 何語覚えればよいか。中身は src/data/coverage.js
const HOW_MANY = {
  slug: "how-many-words",
  title: "英単語は、何語覚えればよい？",
  description: "会話なら約 2,400 語で 94%。会話・動画・旅行案内・ニュース・論文の実際の英文を数え、何語でどこまで分かるかを図で見せます。学習指導要領の語数、論文の目安、1 日の量も。",
  updated: "2026-12-23",
};

const n = (x) => x.toLocaleString("en-US");
const howManyPage = () => story(HOW_MANY.title, "答えは、何をしたいかで変わります。会話なら約 2,400 語。ニュースなら、まず約 4,500 語です。",
  `<section class="story-part">
<h2>覚えた数と、分かる割合。</h2>
<div class="fact-card">
<p class="fact-lead">最初の 2,400 語で、会話は 94% まで届きます。そこから先は、伸びがゆるやかになります。</p>
${lines({
    label: "覚えた語の数と、分かる割合の折れ線。数値は下の表と同じ",
    xs: LEVELS.map((l) => [l.words, n(Math.round(l.words / 100) * 100)]),
    yMin: 60,
    line: 95,
    series: ["会話", "ニュース", "論文"].map((name, i) => ({ name, values: COVERAGE.find((c) => c.name === name).known, note: [[1, "94%"], [2, "91%"]][i] })),
  })}
<p class="fact-sub">横は覚えた語の数、縦は分かる語の割合。灰色の線は、話を聞いて分かる目安の 95% です。</p>
<div class="coverage-scroll" tabindex="0" role="region" aria-label="覚えた語の数ごとの、分かる割合の表">
<table class="coverage">
<thead><tr><th scope="col">読む・聞くもの</th>${LEVELS.map((l) => `<th scope="col"><b>${n(l.words)}</b> 語<small>${l.label}</small></th>`).join("")}</tr></thead>
<tbody>
${COVERAGE.map((c) => `<tr><th scope="row">${c.name}</th>${c.known.map((k) => `<td class="${k >= 95 ? "is-95" : k >= 90 ? "is-90" : ""}">${k.toFixed(1)}%</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table>
</div>
<p class="order-key"><span class="is-95">95% 以上</span><span class="is-90">90% 以上</span></p>
<p class="fact-note">語の段階は <a href="https://github.com/openlanguageprofiles/olp-en-cefrj">CEFR-J Wordlist 1.5</a> の A1・A2・B1・B2。英文は <a href="https://github.com/UniversalDependencies/UD_English-GUM">英文資料 GUM</a> の各 1 万 4 千語前後を、当サイトで数えました。人名や地名は「分かる」に入れ、見出し語が合えば知っているものとしています。実際には、知っている語の別の意味でつまずくことがあります。</p>
</div>
<p class="fact-so"><b>だから</b> 会話が目的なら、難しい語を増やすより、最初の約 2,400 語をすぐ使えるようにします。</p>
</section>
<section class="story-part">
<h2>何 % 分かれば、足りる？</h2>
<div class="fact-pair">
<div class="fact-card"><h3>聞くなら、95% が目安</h3><p class="fact-text">話を聞く実験では、90% でも大半の人が内容をつかめ、95% だと差が小さくなりました。95% に要るのは 2,000〜3,000 の語族という見積もりです。</p><p class="fact-note"><a href="https://doi.org/10.1093/applin/ams074">van Zeeland と Schmitt (2012)。要旨で確認</a></p></div>
<div class="fact-card"><h3>辞書なしで読むなら、98%</h3><p class="fact-text">98% は、50 語に 1 語だけ知らない状態です。ここまで来るには、文章で 8,000〜9,000、話し言葉で 6,000〜7,000 の語族が要る、とされます。</p><p class="fact-note"><a href="https://doi.org/10.3138/cmlr.63.1.59">Nation (2006)。要旨で確認</a></p></div>
</div>
<p class="fact-sub">語族は、use・user・useful などをまとめて 1 つと数える単位です。上の表の「語」とは数え方が違うので、数をそのまま比べることはできません。</p>
</section>
<section class="story-part">
<h2 id="known">みんなは、実際に何語知っている？</h2>
<div class="fact-card">
<p class="fact-lead">日本の大学生は、平均で約 3,700 の語族。会話を聞く目安は超え、辞書なしで読む目安の半分に届きません。</p>
${track({
    rows: KNOWN.map((k) => ({ ...k, text: `約 ${n(Math.round(k.at / 100) * 100)}` })),
    bands: [{ from: 2000, to: 3000, name: "会話を聞いて分かる目安 2,000〜3,000" }, { from: 8000, to: 9000, name: "辞書なしで読む目安 8,000〜9,000" }],
    ticks: [0, 5000, 10000, 15000].map((x) => [x, n(x)]),
    max: 17000,
  })}
<p class="fact-text">点が平均か真ん中の人、太い線は 10 人中 9 人が入る幅です。日本の大学生には、いちばんよく使う語にも抜けがありました。先に埋めるのは、難しい語ではなく、この抜けです。</p>
<p class="fact-note">日本: <a href="https://doi.org/10.7820/vli.v03.2.mclean.et.al">McLean ほか (2014)。要旨で確認</a>。意味を選ぶテスト<br>英語で育った人: <a href="https://doi.org/10.3389/fpsyg.2016.01116">Brysbaert ほか (2016)</a>。「見たことがある」程度も、知っている数に入る測り方<br>テストが違うので、細かい差は比べられません。</p>
</div>
<div class="fact-card">
<p class="fact-lead">段階ごとに見ると、よく使う 5,000 語のうち、このくらい。</p>
${track({
    rows: LEVEL_SIZE.map((l) => ({ name: l.level + (l.eiken ? `（英検${l.eiken}の目安）` : ""), text: l.from === 0 ? `${n(l.to)} 未満` : `${n(l.from)}〜${n(l.to)}`, from: l.from, to: l.to })),
    ticks: [0, 1000, 2000, 3000, 4000, 5000].map((x) => [x, n(x)]),
    max: 5000,
  })}
<p class="fact-text">ギリシャの英語学校では、年に約 100 時間の授業で、約 500 語ずつ増えていました。</p>
<p class="fact-note"><a href="https://www.enl.auth.gr/gala/14th/Papers/English%20papers/Milton&amp;Alexiou.pdf">Milton と Alexiou (2010) の表 2</a>。5,000 語より先の語は数えていないので、上の図の数とは比べられません。</p>
</div>
</section>
<section class="story-part">
<h2>日本で習う量は、4,000〜5,000 語。</h2>
<div class="fact-card">
<ul class="bars">
<li><b>小学校</b><i style="width:14%"></i><span>600〜700 語</span></li>
<li><b>中学校</b><i style="width:36%"></i><span>1,600〜1,800 語</span></li>
<li><b>高校</b><i style="width:50%"></i><span>1,800〜2,500 語</span></li>
</ul>
<p class="fact-note"><a href="https://www.mext.go.jp/content/1407073_09_1_2.pdf">文部科学省『高等学校学習指導要領解説 外国語編・英語編』</a></p>
</div>
</section>
<section class="story-part">
<h2>1 日 10 語なら、どのくらい？</h2>
<div class="fact-pair">
${LEVELS.slice(0, 3).map((l) => `<div class="fact-card pace"><strong>${n(l.words)} 語</strong><p>約 ${Math.round(l.words / 10 / 30.4)} か月</p><small>${l.label}</small></div>`).join("\n")}
</div>
<p class="fact-sub">新しい語を毎日 10 語、休まずに進めた計算です。復習の時間は別に要ります。知っている語は飛ばせるので、実際はもっと短くなります。</p>
<p class="fact-so"><b>だから</b> 1 日の数は少なく決めて、復習を優先します。数は、設定からいつでも変えられます。</p>
</section>`,
  `<a class="cta" href="../?page=path">目的を選んで始める${arrow}</a><a class="cta is-sub" href="../research/">ほかの研究の結果を見る${arrow}</a>`);

// 試験・学校の範囲と、実際の英語の重なり。中身は src/data/overlap.js・usage.js
const OVERLAP = {
  slug: "overlap",
  title: "英検・学校・TOEIC・TOEFL は、実際の英語と重なる？",
  description: "学校で習う単語、TOEIC、TOEFL の単語はどこが重なり、日常会話やニュースはどこに当たるのか。ベン図と実際の英文の数え上げで示し、重点的にやる文法と学び方をまとめます。",
  updated: "2026-12-23",
};

function overlapPage(grammar) {
  const r = REGIONS;
  const label = (x, y, count, text, big) => `<text x="${x}" y="${y}" class="${big ? "v-big" : "v-num"}">${n(count)}</text>${text ? `<text x="${x}" y="${y + (big ? 26 : 20)}" class="v-text">${text}</text>` : ""}`;
  const items = [...grammar.values()];
  const top = Math.max(...Object.values(USAGE).filter(Boolean).flatMap((u) => [u[0], u[2]]));
  const legend = key([["c1", "会話"], ["c2", "ニュース"]]);
  const show = (list) => legend + pairs(list.map((g) => {
    const values = [USAGE[g.id][0], USAGE[g.id][2]];
    return { name: `<a href="../?grammar=${g.id}">${esc(shortTitle(g))}</a>`, values, texts: values.map((v) => perHundred(v).replace("約 ", "")) };
  }), top);
  const counted = items.filter((g) => USAGE[g.id]);
  const by = (at) => (a, b) => USAGE[b.id][at] - USAGE[a.id][at];
  const both = counted.filter((g) => isFocus(g.id, "talk") && isFocus(g.id, "read")).sort(by(0));
  const talk = counted.filter((g) => isFocus(g.id, "talk") && !isFocus(g.id, "read")).sort(by(0));
  const read = counted.filter((g) => !isFocus(g.id, "talk") && isFocus(g.id, "read")).sort(by(2));
  const rare = counted.filter((g) => USAGE[g.id].every((x) => x < 1));
  return story(OVERLAP.title, "単語も文法も、真ん中の重なりがいちばん大事でした。日常会話のほとんどは、そこに入っています。",
    `<section class="story-part">
<h2>単語は、ここが重なる。</h2>
<div class="fact-card">
<svg class="venn" viewBox="0 -32 640 584" role="img" aria-label="学校・TOEIC・TOEFL などの学術語の重なり。3 つとも重なるのは ${n(r.STA)} 語">
<circle cx="320" cy="190" r="170" class="c1"/><circle cx="225" cy="330" r="170" class="c2"/><circle cx="415" cy="330" r="170" class="c3"/>
<text x="320" y="4" class="v-name">学校・英検</text><text x="180" y="540" class="v-name">TOEIC</text><text x="460" y="540" class="v-name">学術・TOEFL</text>
${label(320, 92, r.S, "学校だけ")}${label(128, 360, r.T, "TOEIC だけ")}${label(512, 360, r.A, "学術だけ")}
${label(195, 235, r.ST)}${label(445, 235, r.SA)}${label(320, 430, r.TA)}
${label(320, 290, r.STA, "3 つとも", true)}
</svg>
<p class="fact-note">学校は <a href="https://github.com/openlanguageprofiles/olp-en-cefrj">CEFR-J Wordlist 1.5</a> の A1〜B1 (学習指導要領の語数の合計に合わせた範囲)。TOEIC と学術は、<a href="https://www.newgeneralservicelist.com">New General Service List</a> の基本語に、TOEIC Service List か New Academic Word List を足したもの。英検は出題する単語を公表していないので、公式の目安 (2級が高校卒業程度) に合わせて、学校と同じ円に入れました。どれも、試験の実施団体が公表した一覧ではありません。</p>
</div>
</section>
<section class="story-part">
<h2>日常会話は、ほとんど真ん中。</h2>
<div class="fact-card">
${key([["c1", "3 つの重なり"], ["c-none", "人名・地名と、oh などの相づち"], ["c3", "重なっていない所"], ["c2", "どれにも無い語"]])}
${stack(REAL.map((x) => ({ name: x.name, values: [x.center, x.title, x.part, x.none], text: `${x.center} ・ ${x.title} ・ ${x.part} ・ ${x.none}%` })), ["c1", "c-none", "c3", "c2"])}
<p class="fact-note"><a href="https://github.com/UniversalDependencies/UD_English-GUM">英文資料 GUM</a> の各 1 万 4 千語前後を、当サイトで数えました。</p>
</div>
<p class="fact-so"><b>だから</b> どの試験を受けるにしても、先に真ん中の約 ${n(Math.round(r.STA / 100) * 100)} 語です。試験だけの語は、そのあとで足ります。</p>
</section>
<section class="story-part">
<h2>文法は、学校の範囲で足りている？</h2>
<div class="fact-card">
<p class="fact-lead">会話の文の 97% は、中学までの文法でできていました。</p>
${key([["c1", "中学までの文法で足りる"], ["c-soft", "高校の文法が要る"], ["c2", "その先の文法が要る"]])}
${stack(GRAMMAR_FIT.map((x) => ({ name: x.name, values: [x.junior, x.high - x.junior, 100 - x.high], text: `中学まで ${x.junior}% ・ 高校まで ${x.high}%` })), ["c1", "c-soft", "c2"])}
</div>
<div class="fact-card">
<p class="fact-lead">学校であまり扱わないのは、動詞の無い短い言葉。</p>
<div class="fact-two">
<div><b>会話</b>${dots(NO_VERB.talk)}<span>100 文中 約 <strong>${NO_VERB.talk}</strong> 文</span></div>
<div><b>ニュース</b>${dots(NO_VERB.news)}<span>100 文中 約 <strong>${NO_VERB.news}</strong> 文</span></div>
</div>
<p class="fact-text">No way. や Just a minute. のような言葉です。um や yeah のような相づちやつなぎの語も、会話の語の約 7% を占めます。</p>
<p class="fact-note">機械で見分けた目安です。見分けにくい 6 項目は、数えに入れていません。文に使われた文法を知っていても、すぐ聞き取れる・言えるとは限りません。</p>
</div>
<p class="fact-so"><b>だから</b> 会話で足りないのは、新しい文法より、知っている形をすぐ使う練習です。<a href="../?page=talk">会話の練習へ</a></p>
</section>
<section class="story-part">
<h2 id="focus">どの文法を、重点的にやる？</h2>
<p class="fact-text">数字は、100 文のうち何文に出るかです。</p>
<div class="fact-pair">
<div class="fact-card"><h3>どちらでも多い</h3><p class="fact-sub">まず、ここから。</p>${show(both)}</div>
<div class="fact-card"><h3>会話で多い</h3><p class="fact-sub">話したい人は、次にここ。</p>${show(talk)}</div>
<div class="fact-card"><h3>ニュースで多い</h3><p class="fact-sub">読みたい人は、次にここ。会話だけでは慣れない所です。</p>${show(read)}</div>
<div class="fact-card is-wide"><h3>めったに出ない</h3><p class="fact-sub">どの英文でも 100 文に 1 文未満。試験に出るなら、最後に。</p><p class="fact-text">${rare.map((g) => `<a href="../?grammar=${g.id}">${esc(shortTitle(g))}</a>`).join("、")}</p></div>
</div>
</section>
<section class="story-part">
<h2 id="methods">学び方は、どれがいちばん？</h2>
<div class="fact-card">
<p class="fact-lead">10 の学び方を比べると、「間を空ける」と「思い出す」が抜けていました。</p>
${bars(EFFECTS.map((e, i) => ({ name: e.name, value: e.d, text: e.d.toFixed(2), weak: i > 1 })))}
<p class="fact-note"><a href="https://doi.org/10.3389/feduc.2021.581216">Donoghue と Hattie (2021)。242 の研究、169,179 人のまとめ</a><br>数字は効果量 (d)。0 なら差が無く、0.5 で中くらいの差です。英語に限らない学習ぜんぱんの結果で、覚えたことをすぐ確かめるテストが中心です。</p>
</div>
<div class="fact-card">
<p class="fact-lead">英語の力ごとに見ると、効く練習は分かれます。</p>
<ul class="methods">
${STUDY_METHODS.map((m) => `<li><b>${m.name}</b><p><strong>${m.kind}</strong> ${esc(m.result)}</p><a href="${m.url}">${m.source}。要旨で確認</a></li>`).join("\n")}
</ul>
<p class="fact-note">見た力も相手も違うので、この 4 つは数字の大きさで比べられません。</p>
</div>
<p class="fact-so"><b>だから</b> 土台は、どの目的でも「間を空けて、思い出す」。その上に、読みたい人は読む練習、話したい人は会話と音の練習を足します。<a href="../approach/#no-silver-bullet">どれか 1 つで足りる方法は、ありません。</a></p>
</section>`,
    `<a class="cta" href="../?page=grammar">重点を、文法の地図で見る${arrow}</a><a class="cta is-sub" href="../how-many-words/">何語覚えればよいかを見る${arrow}</a>`);
}

// pages/*.html を読む。地図・丸の並び・矢印は、書くと長いので {europe-map} のような印で置く
export function loadPages(dir = join(ROOT, "pages")) {
  const map = readFileSync(join(dir, "europe-map.html"), "utf8").trim();
  return readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "europe-map.html").sort().map((file) => {
    const { body, ...meta } = readFront(file, readFileSync(join(dir, file), "utf8"), ["title", "description", "updated"]);
    const html = body
      .replace("{europe-map}", map)
      .replaceAll("{root}", "../")
      .replaceAll("{arrow}", arrow)
      .replace(/\{dots (\d+) (\d+)\}/g, (_, n, all) => dots(n, all));
    const left = /\{[^}]*\}/.exec(html);
    if (left) throw new Error(`${file}: ${left[0]} という印はありません`);
    return { ...meta, slug: file.replace(".html", ""), html };
  });
}

const icon = (size, width, body) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const arrow = icon(18, 2.5, '<path d="M5 12h14M13 6l6 6-6 6"/>');

function page({ path, title, description, body, jsonLd, type, section = "guide/", mainClass, image = "og.png" }) {
  const up = "../".repeat(path.split("/").length - 1);
  const url = SITE + path;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} | Engle 英単語</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Engle 英単語">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${up}favicon.svg">
<script>try{var m=JSON.parse(localStorage.getItem("vocab-settings")||"{}").colorMode;if(m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.theme="dark"}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800&family=Zen+Maru+Gothic:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${up}guide/guide.css">
<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll("<", "\\u003c")}</script>
</head>
<body>
<header class="site-header">
<a class="brand" href="${up}"><span class="brand-mark" aria-hidden="true">E</span><span><span lang="ang">Engle</span> 英単語</span></a>
<nav class="site-nav" aria-label="メニュー">
${NAV.map(([href, label]) => `<a href="${up}${href}"${href === section ? ' aria-current="page"' : ""}>${label}</a>`).join("\n")}
</nav>
<a class="header-icon" href="${up}?page=settings" aria-label="設定">${icon(22, 2, '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')}</a>
</header>
<main${mainClass ? ` class="${mainClass}"` : ""}>
${body}
<div class="ask-ai"><span>${icon(18, 2, '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10.5h7"/>')}このページを AI に聞く</span>${aiLinks(pagePrompt(title, url)).map(([name, to]) => `<a href="${esc(to)}" target="_blank" rel="noopener noreferrer">${name}</a>`).join("")}</div>
</main>
</body>
</html>
`;
}

const INDEX = {
  title: "英語の背景ガイド",
  description: "英語の歴史、単語の由来、文法の背景を、言語学の本を出典にして説明するガイドです。つづりと発音のずれ、不規則動詞、do の疑問文などの「なぜ」に答えます。",
};

export function renderGuide({ chapters, sources, extra }, pages = [...extra, ...loadPages()]) {
  const files = new Map();
  files.set("guide/index.html", page({
    ...INDEX,
    path: "guide/",
    type: "website",
    jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: INDEX.title, description: INDEX.description, url: `${SITE}guide/`, inLanguage: "ja" },
    body: `<h1>${INDEX.title}</h1>
<p class="question">「なぜそうなるのか」が分かると、単語も文法も覚えやすくなります。言語学の本と各国の公式文書を出典に、英語の成り立ちと学ばれ方を説明します。</p>
<ol class="chapters">
${chapters.map((c) => `<li><a href="${c.slug}/">${c.art}<strong>${esc(c.title)}</strong><span>${esc(c.question)}</span></a></li>`).join("\n")}
</ol>`,
  }));

  chapters.forEach((c, i) => {
    const link = (to, label) => (to ? `<a href="../${to.slug}/">${label}: ${esc(to.title)}</a>` : "<span></span>");
    const related = c.grammar.length === 0 ? "" : `<section class="related"><h2>この章に関係する文法</h2><ul>
${c.grammar.map((g) => `<li><a href="../../?grammar=${g.id}">${esc(g.title)}</a></li>`).join("\n")}
</ul></section>`;
    files.set(`guide/${c.slug}/index.html`, page({
      path: `guide/${c.slug}/`,
      title: c.title,
      description: c.description,
      type: "article",
      image: `og/${c.slug}.png`,
      jsonLd: {
        "@context": "https://schema.org", "@type": "Article", headline: c.title, description: c.description,
        url: `${SITE}guide/${c.slug}/`, dateModified: c.updated, inLanguage: "ja", image: `${SITE}og/${c.slug}.png`,
        author: { "@type": "Organization", name: "Engle 英単語", url: SITE },
        citation: [...c.used].map((k) => sources[k].text),
      },
      body: `<p class="crumb"><a href="../">ガイド</a> / ${i + 1} 章</p>
${c.art}
<h1>${esc(c.title)}</h1>
<p class="question">${esc(c.question)}</p>
${c.html}
${related}
<section class="sources"><h2>出典</h2><dl>
${[...c.used].map((k) => `<dt id="source-${k}">${k}</dt><dd>${esc(sources[k].text)}<br><a href="${sources[k].url}">${sources[k].url}</a></dd>`).join("\n")}
</dl><p>数字は印刷されたページ番号です。本文は出典をもとに書き下ろしたもので、「学習に使うと」は当サイトの助言です。</p></section>
<nav class="pager" aria-label="前後の章">${link(chapters[i - 1], "前の章")}${link(chapters[i + 1], "次の章")}</nav>`,
    }));
  });

  for (const p of pages) {
    files.set(`${p.slug}/index.html`, page({
      path: `${p.slug}/`,
      title: p.title,
      description: p.description,
      type: "article",
      section: "",
      mainClass: "story",
      jsonLd: {
        "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description,
        url: `${SITE}${p.slug}/`, dateModified: p.updated, inLanguage: "ja", image: `${SITE}og.png`,
        author: { "@type": "Organization", name: "Engle 英単語", url: SITE },
      },
      body: p.html,
    }));
  }

  const newest = (list) => list.map((c) => c.updated).sort().at(-1);
  const urls = [["", newest([...chapters, ...pages])], ...pages.map((p) => [`${p.slug}/`, p.updated]), ["guide/", newest(chapters)], ...chapters.map((c) => [`guide/${c.slug}/`, c.updated])];
  files.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, date]) => `  <url><loc>${SITE}${path}</loc><lastmod>${date}</lastmod></url>`).join("\n")}
</urlset>
`);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const guide = loadGuide();
    const files = renderGuide(guide);
    files.set("guide/guide.css", ["tokens.css", "guide/guide.css", "story.css", "mouth.css", "guide/pages.css", "charts.css"].map((f) => readFileSync(join(ROOT, "src", f), "utf8")).join("\n"));
    rmSync(join(ROOT, "public/guide"), { recursive: true, force: true });
    for (const [path, text] of files) {
      mkdirSync(join(ROOT, "public", path, ".."), { recursive: true });
      writeFileSync(join(ROOT, "public", path), text);
    }
    // アプリから章へ戻るための一覧
    writeFileSync(join(ROOT, "src/data/guide.generated.json"), JSON.stringify(guide.chapters.map((c) => ({
      slug: c.slug, title: c.title, words: [...c.words], grammar: c.grammar.map((g) => g.id),
    }))));
    console.log(`ガイド: ${guide.chapters.length} 章`);
  } catch (e) {
    console.error(`ガイドの誤り: ${e.message}`);
    process.exit(1);
  }
}
