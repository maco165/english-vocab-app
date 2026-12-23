// guide/*.md と pages/*.html から、1 つずつ URL を持つ静的なページと sitemap.xml を public/ に作る。
// 本文で使う書き方: [[demand]] は単語へのリンク、[HW 205] は出典と印刷ページ、_ask_ は英語の語。
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import { MAP_STAGES, ROLES, shortTitle } from "../src/data/grammarRoles.js";
import { FRAME, GROUPS, PATHS } from "../src/data/paths.js";
import { aiLinks, pagePrompt } from "../src/utils/askAi.js";
import { buildData } from "./build-data.mjs";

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
    c.html = marked.parse(md)
      .replaceAll("<em>", '<em lang="en">')
      .replaceAll("<table>", '<div class="table-wrap" tabindex="0" role="region" aria-label="表"><table>')
      .replaceAll("</table>", "</table></div>");
    // かぎ括弧が太字の端にあると Markdown が太字と見なさず、記号のまま出る
    if (/\*\*|(^|[^\w])_\w/.test(c.html.replace(/<[^>]*>/g, ""))) fail("太字か斜体の記号が、本文にそのまま残っています");
  }
  for (const p of PATHS) {
    for (const id of p.grammar) if (!grammar.has(id)) throw new Error(`paths.js の ${p.key}: 文法 ${id} はありません`);
  }
  return { chapters, sources, extra: [{ ...APPROACH, html: approachPage(grammar) }, { ...GRAMMAR_MAP, html: grammarMapPage(grammar) }] };
}

// 学び方の枠組みと 4 つの道すじのページ。中身は src/data/paths.js (アプリの道すじの画面と共通)
const APPROACH = {
  slug: "approach",
  title: "理由から始める、英語の学び方",
  description: "技術の文書やログを読む、試験に受かる、海外の人と話す、話せる人に憧れる。理由ごとに、何から覚えて、どう練習するかを、研究と実際の英文のデータをもとに説明します。",
  updated: "2026-12-23",
};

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

// pages/*.html を読む。地図・丸の並び・矢印は、書くと長いので {europe-map} のような印で置く
export function loadPages(dir = join(ROOT, "pages")) {
  const map = readFileSync(join(dir, "europe-map.html"), "utf8").trim();
  return readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "europe-map.html").sort().map((file) => {
    const { body, ...meta } = readFront(file, readFileSync(join(dir, file), "utf8"), ["title", "description", "updated"]);
    const html = body
      .replace("{europe-map}", map)
      .replaceAll("{root}", "../")
      .replaceAll("{arrow}", arrow)
      .replace(/\{dots (\d+) (\d+)\}/g, (_, n, all) =>
        `<div class="dots" role="img" aria-label="${all} 文のうち約 ${n} 文">${'<i class="on"></i>'.repeat(n)}${"<i></i>".repeat(all - n)}</div>`);
    const left = /\{[^}]*\}/.exec(html);
    if (left) throw new Error(`${file}: ${left[0]} という印はありません`);
    return { ...meta, slug: file.replace(".html", ""), html };
  });
}

const icon = (size, width, body) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const arrow = icon(18, 2.5, '<path d="M5 12h14M13 6l6 6-6 6"/>');

function page({ path, title, description, body, jsonLd, type, section = "guide/", mainClass }) {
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
<meta property="og:image" content="${SITE}og.png">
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
<p class="question">「なぜそうなるのか」が分かると、単語も文法も覚えやすくなります。言語学の本を出典に、英語の成り立ちを説明します。</p>
<ol class="chapters">
${chapters.map((c) => `<li><a href="${c.slug}/"><strong>${esc(c.title)}</strong><span>${esc(c.question)}</span></a></li>`).join("\n")}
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
      jsonLd: {
        "@context": "https://schema.org", "@type": "Article", headline: c.title, description: c.description,
        url: `${SITE}guide/${c.slug}/`, dateModified: c.updated, inLanguage: "ja", image: `${SITE}og.png`,
        author: { "@type": "Organization", name: "Engle 英単語", url: SITE },
        citation: [...c.used].map((k) => sources[k].text),
      },
      body: `<p class="crumb"><a href="../">ガイド</a> / ${i + 1} 章</p>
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
    files.set("guide/guide.css", ["tokens.css", "guide/guide.css", "story.css", "guide/pages.css"].map((f) => readFileSync(join(ROOT, "src", f), "utf8")).join("\n"));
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
