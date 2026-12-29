// guide/*.md と pages/*.html から、1 つずつ URL を持つ静的なページと sitemap.xml を public/ に作る。
// 本文で使う書き方: [[demand]] は単語へのリンク、[HW 205] は出典と印刷ページ、_ask_ は英語の語、{図 名前} は figures.mjs の図、
// ```名前 〜 ``` は blocks.mjs の図・答え・問題。
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import { isFocus, perHundred } from "../src/data/focus.js";
import { EFFECTS, GRAMMAR_FIT, NO_VERB, REAL, REGIONS, STUDY_METHODS } from "../src/data/overlap.js";
import { USAGE } from "../src/data/usage.js";
import { COMPARE, NOTES, ROLE_LABEL } from "../src/data/compare.js";
import { AFTER, APP_TRIAL, MIXED, OPPOSITE, PREPOSITIONS, SECOND, SOUND, STAGES, TRY, WAYS } from "../src/data/connect.js";
import { CHANCE, DISTANCE, HOURS, MEDIA, SCHOOL_WORDS, SHARED, TESTS } from "../src/data/countries.js";
import { BANDS, COVERAGE, LEVEL_SIZE, LEVELS, NATIVE } from "../src/data/coverage.js";
import { CORES, IMAGE_USES } from "../src/data/images.js";
import { MENU, REPO } from "../src/data/menu.js";
import { mouth, MOUTH_BOX } from "../src/data/mouths.js";
import { CONTRASTS, SOUND_STEPS } from "../src/data/sounds.js";
import { MAP_STAGES, ROLES, shortTitle } from "../src/data/grammarRoles.js";
import { FRAME, GROUPS, METHODS, PATHS } from "../src/data/paths.js";
import { aiLinks, pagePrompt } from "../src/utils/askAi.js";
import { EXAMS } from "../src/utils/exams.js";
import { forecast } from "../src/utils/srs.js";
import { buildData } from "./build-data.mjs";
import { block } from "./blocks.mjs";
import { bars, key, lines, pairs, scatter, stack, track } from "./charts.mjs";
import { FIGURES, gradeStep } from "./figures.mjs";
import { BEFORE, HISTORY } from "./reading-cards.mjs";
import { worldPage } from "./world-page.mjs";

const ROOT = join(import.meta.dirname, "..");
const SITE = "https://maco165.github.io/english-vocab-app/";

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

// 節の題で決まる見た目 (chapter.css)
const SECTION = { 学習に使うと: "use", 確かめる: "check" };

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
      if (to !== `../../${COUNTRIES.slug}/` && !slugs.has(/^\.\.\/([^/]+)\/$/.exec(to)?.[1])) fail(`リンク ${to} は開けません (章へは ../章の名前/ と書く)`);
    }

    // 事実を述べる節には、出典が 1 つ以上要る。助言の節・確かめる問題と、まとめて末尾に出典を書く部品の表の節は除く
    for (const part of c.body.split(/^## /m).slice(1)) {
      const title = part.split("\n")[0];
      if (!/^(学習に使うと|確かめる|頭:|根:|尾:|三つの注意)/.test(title) && !/\[[A-Z]+ [\d-]+\]/.test(part)) {
        fail(`「${title}」の節に出典がありません`);
      }
    }
    c.cites = []; // 本文に出る順の「出典 ページ」。何番目かを、小さな番号にして見せる
    const blocks = [];
    let ids = 0;
    const md = c.body
      // 語には、単語データの 1 つ目の意味を添える。別の意味なら [[demand|求める]]、要らなければ [[aid|]]。続けて（…）と書いてあれば添えない。
      // 意味の「）」のあとに日本語が続くときは、間の空白を取る
      // 札の中では、[[*trans*port]] と書くと、注目する文字に印が付く
      .replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\](（| (?=[ぁ-んァ-ヶ一-龠]))?/g, (_, w, meaning, next = "") => {
        const word = words.get(w.replaceAll("*", "").toLowerCase());
        if (!word) fail(`単語 ${w} は収録していません`);
        c.words.add(word.id);
        const ja = next === "（" ? "" : (meaning ?? word.japanese.split("、")[0]);
        return `<a class="word" lang="en" href="../../?word=${encodeURIComponent(word.english)}">${w.includes("*") ? w.replace(/\*(.+?)\*/g, "<i>$1</i>") : esc(word.english)}</a>${ja ? `（${esc(ja)}）` : next}`;
      })
      .replace(/ ?\[([A-Z]+)(?: ([\d-]+))?\](?!\()/g, (_, key, page) => {
        if (!sources[key]) fail(`出典 ${key} はありません`);
        if (page && page.split("-").some((n) => n < 1 || n > sources[key].pages)) fail(`出典 ${key} に ${page} ページはありません`);
        c.used.add(key);
        const cite = page ? `${key} ${page}` : key;
        const n = c.cites.indexOf(cite) + 1 || c.cites.push(cite);
        return `&NoBreak;<a class="cite" href="#s${n}" aria-label="出典 ${n}">${n}</a>`; // 番号だけが次の行へ落ちないようにする
      })
      .replace(/^```(\S+)(?: (.*))?\n([^]*?)\n```$/gm, (_, name, info = "", text) => `<div data-block="${blocks.push(block(name, info, text, { id: () => `q${++ids}`, fail })) - 1}"></div>`);
    c.html = marked.parse(md.replace(/^\{図 (.+)\}$/gm, (_, name) => {
      if (!FIGURES[name]) fail(`図 ${name} はありません`);
      return `<div class="figure">${FIGURES[name](c.body, c.updated)}</div>`;
    }))
      .replace(/<div data-block="(\d+)"><\/div>/g, (_, i) => blocks[i])
      .split(/(?=<h2>)/)
      .map((part) => {
        const title = /^<h2>(.*?)<\/h2>/.exec(part)?.[1];
        return title ? `<section${SECTION[title] ? ` class="${SECTION[title]}"` : ""}>\n${part.trim()}\n</section>\n` : part;
      })
      .join("")
      .replace(/<td>(年長|小\d|中\d|中学)<\/td>/g, (_, g) => `<td class="g${gradeStep(g)}">${g}</td>`)
      .replace(/([、。]?)<em>(-[^<]+|[^<]+-)<\/em>/g, (_, mark, part) => `${mark && `${mark}<wbr>`}<em class="part" lang="en">${part}</em>`) // _-ment_ のような部品は、- の後ろでなく、前の句読点で行を分ける
      .replaceAll("<em>", '<em lang="en">')
      .replace(/<table>[^]*?<\/table>/g, '<div class="table-wrap" tabindex="0" role="region" aria-label="表">$&</div>');
    // かぎ括弧が太字の端にあると Markdown が太字と見なさず、記号のまま出る
    if (/\*\*|(^|[^\w])_\w/.test(c.html.replace(/<[^>]*>/g, ""))) fail("太字か斜体の記号が、本文にそのまま残っています");
  }
  for (const p of PATHS) {
    for (const id of p.grammar) if (!grammar.has(id)) throw new Error(`paths.js の ${p.key}: 文法 ${id} はありません`);
  }
  return { chapters, sources, extra: [{ ...APPROACH, html: approachPage(grammar) }, { ...GRAMMAR_MAP, html: grammarMapPage(grammar) }, { ...JAPANESE, html: japanesePage(grammar) }, { ...SOUNDS, html: soundsPage() }, { ...IMAGERY, html: imageryPage() }, { ...HOW_MANY, html: howManyPage() }, { ...OVERLAP, html: overlapPage(grammar, data.words) }, { ...COUNTRIES, html: countriesPage() }, worldPage(data.world), { ...CONNECT, html: connectPage() }] };
}

// 学び方の枠組みと 4 つの道すじのページ。中身は src/data/paths.js (アプリの進み具合と共通)
const APPROACH = {
  slug: "approach",
  title: "理由から始める、英語の学び方",
  description: "技術の文書やログを読む、試験に受かる、海外の人と話す、話せる人に憧れる。理由ごとに、何から覚えて、どう練習するかを、研究と実際の英文のデータをもとに説明します。",
  updated: "2026-12-23",
};

// 高いほうを目立たせる。2 本ずつの組で比べる
const methodChart = ({ name, unit = "", rows, max = 100 }) => `${name ? `<p>${name}</p>` : ""}${bars(rows.map(([label, value], i) => ({ name: label, value, text: value.toFixed(unit ? 0 : 2) + unit, cls: value < rows[i ^ 1][1] ? "is-weak" : "" })), max)}`;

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
<a class="story-back" href="../guide/">読み物の一覧へ</a>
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
<section class="story-actions"><a class="cta" href="../?page=progress">理由を選んで始める${arrow}</a><a class="cta is-sub" href="../research/">ほかの研究の結果を見る${arrow}</a></section>`;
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
<a class="story-back" href="../guide/">読み物の一覧へ</a>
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
<a class="story-back" href="../guide/">読み物の一覧へ</a>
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
<p class="fact-so"><b>だから</b> アプリで、どちらに聞こえたかを選ぶ練習ができます。声は合成した音声で、アメリカとイギリスの男女 4 人の声を順に使います。</p>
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
${CORES.map((c) => `<div class="fact-card"><svg class="core-image" viewBox="0 0 100 80" role="img" aria-label="${c.word}: ${c.core}">${c.svg}</svg><b lang="en">${c.word}</b><strong>${c.core}</strong><p lang="en">${c.ex}</p></div>`).join("\n")}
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
<h2>語呂合わせは、思い出す練習と組む。</h2>
<div class="fact-card"><p class="fact-text">音の似た日本語と絵を結びつける覚え方 (キーワード法) は有名です。しかし中国の大学生 121 人の実験では、訳を書くテストで、語の部品で覚える方法や、自分なりの覚え方に負けました。一方、思い出す練習と組むと、読み直すだけより多く覚えた実験もあります。</p><p class="fact-note"><a href="https://doi.org/10.1177/1362168814541734">Wei (2014)。要旨で確認</a>、<a href="https://doi.org/10.1016/j.heliyon.2024.e25212">Qu ほか (2024)。中国の大学生 110 人</a></p></div>
<p class="fact-so"><b>だから</b> イメージは入口に使い、覚えるのは、間を空けたクイズに任せます。<a href="../connect/">ほかのつなげ方と比べる</a></p>
</section>`,
  `<a class="cta" href="../?page=progress">理由を選んで始める${arrow}</a><a class="cta is-sub" href="../japanese-learners/">つまずきやすい所を読む${arrow}</a>`);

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
<p class="fact-lead">日本の大学生は、よく使う 8,000 の語族のうち、約 3,700。いちばんよく使う 1,000 にも、抜けがあります。</p>
${lines({
    label: "日本の大学生が、1,000 の語族ごとの段で正しく選べた割合。学部の偏差値で 3 つに分けた",
    xs: BANDS[0].values.map((_, i) => [i + 1, `${i + 1}`]),
    xMin: 0.5,
    yMin: 0,
    step: 20,
    line: 25,
    series: BANDS.map((g, i) => ({ ...g, note: i === 1 ? undefined : [0, `${g.values[0]}%`, i === 2] })),
  })}
<p class="fact-sub">横は、よく使う順に 1,000 の語族ずつ分けた段。縦は、意味を正しく選べた割合。線は学部の偏差値ごとです。灰色の線は、当てずっぽうでも当たる 25%。</p>
<p class="fact-note"><a href="https://doi.org/10.7820/vli.v03.2.mclean.et.al">McLean ほか (2014) の表 5</a>。日本の大学生 3,427 人</p>
</div>
<div class="fact-card">
<p class="fact-lead">英語で育った人は、大人になっても増え続けます。</p>
${track({
    rows: NATIVE.map((k) => ({ ...k, text: `約 ${n(k.at)}` })),
    ticks: [0, 5000, 10000, 15000].map((x) => [x, n(x)]),
    max: 17000,
  })}
<p class="fact-text">語のもと（unhappy なら happy）で数えた値です。点が真ん中の人、太い線は 10 人中 9 人が入る幅。「見たことがある」程度も入ります。</p>
<p class="fact-note"><a href="https://doi.org/10.3389/fpsyg.2016.01116">Brysbaert ほか (2016)</a>。テストも数え方も違うので、上の大学生の数とは比べられません。<a href="../countries/#caution">国ごとの数を比べられない理由</a></p>
</div>
<div class="fact-card">
<p class="fact-lead">段階ごとに見ると、よく使う 5,000 語のうち、このくらい。</p>
${track({
    rows: LEVEL_SIZE.map((l) => ({ name: l.level + (l.eiken ? `（英検${l.eiken}の目安）` : ""), text: l.from === 0 ? `${n(l.to)} 未満` : `${n(l.from)}〜${n(l.to)}`, from: l.from, to: l.to })),
    ticks: [0, 1000, 2000, 3000, 4000, 5000].map((x) => [x, n(x)]),
    max: 5000,
  })}
<p class="fact-text">ギリシャの英語学校では、年に約 100 時間の授業で、約 500 語ずつ増えていました。</p>
<p class="fact-note"><a href="https://www.enl.auth.gr/gala/14th/Papers/English%20papers/Milton&amp;Alexiou.pdf">Milton と Alexiou (2010) の表 2</a>。5,000 語より先は数えていません。</p>
</div>
<p class="fact-so"><b>だから</b> 先に埋めるのは、難しい語ではなく、よく使う語の抜けです。アプリは、よく使う語から順に出します。</p>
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
  `<a class="cta" href="../?page=progress">目的を選んで始める${arrow}</a><a class="cta is-sub" href="../research/">ほかの研究の結果を見る${arrow}</a>`);

// 試験・学校の範囲と、実際の英語の重なり。中身は src/data/overlap.js・usage.js
const OVERLAP = {
  slug: "overlap",
  title: "英検・学校・TOEIC・TOEFL は、実際の英語と重なる？",
  description: "学校で習う単語、TOEIC、TOEFL の単語はどこが重なり、日常会話やニュースはどこに当たるのか。ベン図と実際の英文の数え上げで示し、重点的にやる文法と学び方をまとめます。",
  updated: "2026-12-24",
};

function overlapPage(grammar, words) {
  const r = REGIONS;
  const core = words.filter(EXAMS.core.learn).length;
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
<div class="fact-card">
<p class="fact-lead">真ん中の語だけを、先に覚える。</p>
<p class="fact-text">アプリの単語カードでは ${n(core)} 語です。1 日 10 語なら、約 ${n(Math.round(forecast(core, 10).days / 10) * 10)} 日で全部を始め終わります。</p>
<p><a class="cta" href="../?goal=core">この語だけを覚える${arrow}</a></p>
<p class="fact-note">${n(r.STA)} 語との差は、冠詞や代名詞のように文法で学ぶ語と、別つづりや略語、最初に覚える意味が難しめの語です。日数は、毎日解いて 9 割正解したときの見込みです。</p>
</div>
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
${bars(EFFECTS.map((e, i) => ({ name: e.name, value: e.d, text: e.d.toFixed(2), cls: i > 1 ? "is-weak" : "" })))}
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

// 日本とほかの国の差と共通点。中身は src/data/countries.js
const COUNTRIES = {
  slug: "countries",
  title: "日本とほかの国の英語は、どこが違って、どこが同じ？",
  description: "授業の時間、習う語の数、言葉の遠さ、教室の外で触れる量を、日本・韓国・中国・台湾・北欧などで比べました。国が違っても英語の力と結び付いていたことも、公式の調査から図で見せます。",
  updated: "2026-12-23",
};

// 日本だけ色を変える
const japan = (r) => ({ ...r, cls: r.name.startsWith("日本") ? "c2" : "c1" });
const countriesPage = () => story(COUNTRIES.title, "授業の時間は、スウェーデンとほぼ同じです。差を生んでいそうなのは、言葉の遠さと、教室の外で触れる量でした。",
  `<section class="story-part">
<h2>授業の時間は、北欧と大きくは違わない。</h2>
<div class="fact-card">
<p class="fact-lead">義務教育の間に外国語を習う時間は、日本が約 508 時間。スウェーデンやフィンランドに近く、ドイツやフランスより短めです。</p>
${bars(HOURS.map((h) => japan({ ...h, value: h.hours, text: `${h.hours}${h.to ? `〜${h.to}` : ""} 時間` })))}
<p class="fact-note">欧州: <a href="https://eurydice.eacea.ec.europa.eu/media/3041/download">Eurydice (2023)</a>。第一外国語の最低の時間で、フランスとフィンランドは英語とは限りません。<br>日本・韓国・中国・台湾: 国の課程の授業時間から計算。中国と台湾は、年の週数や 1 コマの長さに幅があるので、薄い色で延ばしています。塾や宿題は入っていません。<br>日本で小学 3 年生から始まったのは 2020 年度です。いまの大人は、この時間では習っていません。</p>
</div>
</section>
<section class="story-part">
<h2>習う語の数を決めているのは、東アジア。</h2>
<div class="fact-card">
<p class="fact-lead">点は左から、小学校・中学校・高校の終わりまでに習う語の数です。</p>
${track({ rows: SCHOOL_WORDS.map(japan), ticks: [0, 1000, 2000, 3000, 4000].map((x) => [x, n(x)]), max: 4800 })}
<p class="fact-text"><b>多い順には並べられません。</b>韓国は act・action・active をまとめて 1 語、日本は別々に数えます。日本の数は「少なくとも」、韓国の数は「ここまで」という決まりです。韓国には 3,500 語まで進む科目もあります。</p>
<p class="fact-text">調べた 10 の国・地域のうち、数を決めていたのは、この 4 つだけです。ノルウェーの課程は、「いろいろな語を使って表す」のように、質で書いています。</p>
<p class="fact-note"><a href="https://www.mext.go.jp/content/20210531-mxt_kyoiku01-100002608_010.pdf">日本 (2017・2018)</a>、<a href="http://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf">中国 (2022、高校は 2020 年の改訂)</a>、<a href="https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=141&amp;boardSeq=93458&amp;lev=0&amp;searchType=null&amp;statusYN=W&amp;page=1&amp;s=moe&amp;m=0404&amp;opType=N">韓国 (2022)</a>、台湾 (2018)、<a href="https://data.udir.no/kl06/v201906/laereplaner-lk20/ENG01-06.pdf?lang=eng">ノルウェー</a>の課程の文書</p>
</div>
</section>
<section class="story-part">
<h2>大きな違いの 1 つは、言葉の遠さ。</h2>
<div class="fact-card">
<p class="fact-lead">英語を話す人が日本語を習うには、ノルウェー語の 3 倍以上の時間がかかります。</p>
${bars(DISTANCE.map((d) => ({ name: d.name, value: d.weeks, text: `約 ${d.weeks} 週`, cls: d.name.startsWith("日本") ? "c2" : "c1" })))}
<p class="fact-text">語順も、文字も、音も、語のもとも違うからです。<b>北欧の人と同じ速さで進まなくても、努力が足りないわけではありません。</b></p>
<p class="fact-note"><a href="https://csclub.uwaterloo.ca/~rfburger/fsi-gurt-1999-07.pdf">Jackson と Kaplan (1999)</a>。アメリカの外交官が、仕事で使えるようになるまでの週数です。日本人が英語を習う時間を測ったものではありません。</p>
</div>
<p class="fact-so"><b>だから</b> 違う所を先に知っておくと、楽になります。<a href="../japanese-learners/">日本人がつまずきやすい所を見る</a></p>
</section>
<section class="story-part">
<h2>もう 1 つの手がかりは、教室の外で触れる量。</h2>
<div class="fact-card">
<p class="fact-lead">欧州では、映画やゲームで英語によく触れる国ほど、中学生の英語の力が高い傾向でした。</p>
${key([["c1", "外国の番組や映画は、字幕かそのまま"], ["c2", "吹き替えや語りが入る"]])}
${scatter({
    label: "欧州 13 の国と地域の、メディアで英語に触れる量と、B1 以上に届いた中学生の割合",
    points: MEDIA.map((m) => ({ name: m.name, x: m.media, y: m.level, cls: m.dub ? "c2" : "c1", side: m.side })),
    x: { min: 0.9, max: 3.1, ticks: [[0.9, "← 触れる量が少ない", "start"], [3.1, "多い →", "end"]] },
    y: { min: 0, max: 92, ticks: [0, 20, 40, 60, 80].map((v) => [v, `${v}%`]) },
  })}
<p class="fact-sub">縦は、英検 2級くらい（B1）以上に届いた中学生の割合です。</p>
<p class="fact-text">オランダのように、触れる量が中くらいでも力の高い国があり、同じくらい触れていても届かない国もあります。国の平均どうしの関係なので、「触れたから伸びた」とまでは言えません。</p>
<p class="fact-note"><a href="https://ec.europa.eu/assets/eac/languages/library/studies/executive-summary-eslc_en.pdf">欧州委員会の調査 (2012)</a>。約 54,000 人、2011 年に実施。触れる量は、報告の図の棒の長さから読み取った値です。ベルギーはフランス語圏。日本は参加していません。</p>
</div>
<div class="fact-card">
<p class="fact-lead">日本の中学 3 年生も、授業の外で英語を使う機会があった人ほど、正答率が高くなっていました。</p>
${bars(CHANCE.map((c, i) => ({ name: `${c.name}<small>生徒の ${c.share.toFixed(1)}%</small>`, value: c.score, text: `${c.score.toFixed(1)}%`, cls: i === 0 ? "c2" : "is-weak" })), 100)}
<p class="fact-text">「授業やそのための学習以外で、英語を使う機会が十分にあった」に、はっきり当てはまると答えたのは 8 人に 1 人ほど。いちばん多い答えは「当てはまらない」でした。</p>
<p class="fact-note"><a href="https://www.nier.go.jp/23chousakekkahoukoku/report/data/23summary.pdf">国立教育政策研究所 (2023) 全国学力・学習状況調査</a>。棒は、聞く・読む・書くの平均正答率。英語が好きだから使う、という向きもありえます。</p>
</div>
<p class="fact-sub">日本と北欧を、同じ質問で比べた調査は見つかりませんでした。スウェーデンの小学 4 年生 76 人の日記では、学校の外で週に約 7 時間、英語に触れていました（<a href="https://www5.kau.se/sites/default/files/Dokument/subpage/2014/01/sundqvist_sylv_n_2014_language_related_computer_79189.pdf">Sundqvist と Sylvén, 2014</a>）。</p>
<p class="fact-so"><b>だから</b> 教室と問題集の外に、英語を使う時間を少し作ります。<a href="../?page=read">短い文章を読む</a>、<a href="../?page=talk">会話を練習する</a></p>
</section>
<section class="story-part">
<h2 id="shared">国が違っても、同じこと。</h2>
<div class="fact-card">
<p class="fact-lead">英語の力と結び付いていたものは、欧州でも日本でも重なりました。</p>
<ul class="shared">
<li><b>教室の外で触れる量</b><p>映画・ゲーム・音楽など。欧州のほとんどの国で、大きな関係がありました。</p></li>
<li><b>授業の中で英語を使う量</b><p>欧州の多くの国と日本で、授業で英語を話す量が多いほど、力が高い傾向でした。</p></li>
<li><b>役に立つと思う気持ち</b><p>欧州ではすべての国で関係がありました。日本でも、弱い関係があります。</p></li>
</ul>
<p class="fact-text"><b>早く始めること</b>は、条件しだいです。欧州の調査では、同じ国の中で早く始めた人のほうが高い傾向でした。一方、スイスの研究では、週に数時間だけの授業だと、早く始めた差は残りませんでした。</p>
<p class="fact-note"><a href="https://ec.europa.eu/assets/eac/languages/library/studies/executive-summary-eslc_en.pdf">欧州委員会の調査 (2012)</a>、<a href="https://www.mext.go.jp/content/20240517-mxt_chousa02-000034685_011.pdf">横浜国立大学 (2024)。全国調査の分析</a>、<a href="https://doi.org/10.14746/ssllt.2014.4.3.8">スイスの研究 (2014)。要旨で確認</a></p>
</div>
<div class="fact-pair">
<div class="fact-card">
<p class="fact-lead">よく使う語から覚えるのも、共通です。</p>
<p class="fact-text">150 を超える母語の人を調べた研究では、どの語が知られやすいかの半分近く（46%）を、よく使うかどうかと、語の長さで説明できました。例外は外来語です。日本の大学生は、カタカナ語になっている語を、よく知っていました。</p>
${bars([{ name: "カタカナ語がある語", value: 83.9, text: "83.9%", cls: "c2" }, { name: "ほかの語", value: 49.9, text: "49.9%", cls: "is-weak" }], 100)}
<p class="fact-note"><a href="https://doi.org/10.1177/0267658320934526">Brysbaert ほか (2021)</a>。棒は <a href="https://doi.org/10.29140/vli.v13n1.1234">Aizawa (2024)</a>。日本の大学生 134 人が、正しく選べた割合です。2 つの組は語の難しさをそろえていないので、差のすべてがカタカナのおかげとは言えません。</p>
</div>
<div class="fact-card">
<p class="fact-lead">文法が身につく順番は、似ているけれど、母語で変わります。</p>
<div class="order-table">
<table><thead><tr><th scope="col"></th><th scope="col">日本語の人</th><th scope="col">スペイン語の人</th></tr></thead><tbody>
<tr><th scope="row">a と the</th><td class="late">いつも後ろ</td><td class="early">前のほう</td></tr>
<tr><th scope="row">複数の -s</th><td class="middle">真ん中</td><td class="early">前のほう</td></tr>
<tr><th scope="row">持ち主の 's</th><td class="middle">少し後ろ</td><td class="late">後ろのほう</td></tr>
</tbody></table>
</div>
<p class="fact-text">正しく使えるようになる順番です。母語に同じ仕組みがあるほど、前に来やすくなります。日本語には a と the がなく、「の」は 's に似ています。</p>
<p class="fact-note"><a href="https://doi.org/10.1017/S0272263115000352">Murakami と Alexopoulou (2016)</a>。7 つの母語、約 10,000 本の英作文</p>
</div>
</div>
<div class="fact-card">
<p class="fact-lead">9 つの国・地域の課程に、共通して書かれていること。</p>
${bars(SHARED.map((x) => ({ name: x.name, value: x.count, text: `${x.count} / 9`, cls: "c1" })), 9)}
<p class="fact-text">日本の課程の解説には、「多読」という言葉が出てきません。中国の課程は、中学 3 年生の終わりまでに、学校の外で合わせて 15 万語以上読むことを求めています。</p>
<p class="fact-note">日本・韓国・中国・台湾・イングランド・アメリカ・シンガポール・フィリピン・インドの文書を、当サイトで読んで数えました。イングランドとアメリカは、国語にあたる教科です。<a href="../guide/english-classes-around-the-world/">文法を習う学年の比較へ</a></p>
</div>
</section>
<section class="story-part">
<h2 id="caution">国で比べられない数字も、ある。</h2>
<div class="fact-card">
<p class="fact-lead">知っている語の数は、テストの上限と、受けた人で大きく変わります。</p>
${track({
    rows: TESTS.map((t) => japan({ ...t, from: 0, text: `約 ${n(Math.round(t.at / 100) * 100)}` })),
    ticks: [0, 5000, 10000, 15000, 20000].map((x) => [x, n(x)]),
    max: 20000,
  })}
<p class="fact-text">太い線は、そのテストで測れる上限まで。日本の大学生の約 3,700 は、8,000 の語族までしか聞かないテストの値です。英語を専攻する学生に広いテストをすると、約 8,100 になりました。4 択なので、どれも少し多めに出ます。</p>
<p class="fact-note"><a href="https://doi.org/10.7820/vli.v03.2.mclean.et.al">McLean ほか (2014)</a>、<a href="https://kansai-u.repo.nii.ac.jp/record/17312/files/KU-0020-20200630-01.pdf">Nakata ほか (2020)</a>、<a href="https://doi.org/10.7146/aul.348.99">Horslund (2019)</a></p>
</div>
<div class="fact-card">
<p class="fact-lead">TOEFL の平均点の「国別ランキング」は、作っている団体が誤用だと書いています。</p>
<p class="fact-text">受けるのは留学したい人などに限られ、その国の英語の力を表さないからです。だから、このページにも順位は載せていません。</p>
<p class="fact-note"><a href="https://www.ets.org/pdfs/toefl/toefl-ibt-test-score-data-summary-2025.pdf">ETS (2025) TOEFL iBT Test and Score Data Summary</a></p>
</div>
</section>
<section class="story-part">
<h2>今日から、できること。</h2>
<ol class="sound-steps">
<li><b>教室の外で、英語に触れる時間を決める</b><p>好きな動画やゲームを、英語のまま 10 分から。</p></li>
<li><b>よく使う語の抜けを、先に埋める</b><p>カタカナ語は近道になります。ただし、意味や音がずれる語もあります。</p></li>
<li><b><a href="../?grammar=38">a と the</a>、<a href="../?grammar=39">数えられる名詞</a> は、長く付き合う</b><p>日本語に無いので、だれでも時間がかかります。読むときに気にする所から始めます。</p></li>
</ol>
</section>`,
  `<a class="cta" href="../?page=progress">理由を選んで始める${arrow}</a><a class="cta is-sub" href="../how-many-words/">何語覚えればよいかを見る${arrow}</a>`);

// 単語を何とつなげるか。中身は src/data/connect.js
const CONNECT = {
  slug: "connect",
  title: "英単語は、何とつなげると覚えやすい？",
  description: "語の部品、カタカナ語、絵、語呂合わせ、2 語セット、自分のこと。何とつなげると覚えやすく、どうつなげると逆効果になるのかを、研究の数字と図で見せます。",
  updated: "2026-12-23", // 意味どうしのつなげ方を足した
};

const chain = (items) => `<p class="chain">${items.map((x) => (typeof x === "string" ? `<i>${x}</i>` : `<span class="${x[0]}"><b>${x[1]}</b>${x[2]}</span>`)).join("")}</p>`;
const PICTURES = {
  slope: '<svg class="way-picture" viewBox="0 0 200 90" aria-hidden="true"><path class="c1 fill" d="M20 80L170 14V80Z"/><g class="c2 line"><circle cx="112" cy="16" r="7"/><path d="M110 24L104 38M104 38L112 44M104 38L94 45M108 29L118 32"/></g></svg>',
  steps: '<svg class="way-picture" viewBox="0 0 200 90" aria-hidden="true"><path class="c1 line" d="M20 80H60V60H100V40H140V20H180"/><g class="c2 line"><path d="M34 52L96 21M85 19L96 21L91 31"/></g></svg>',
};
// 真ん中の語と、つなぐ相手。相手の数は覚え具合で増える
const net = (links) => {
  const [y, box] = [null, [[75], "42 340 66"], [[50, 100], "34 340 82"], [[28, 75, 122], "12 340 126"]][links.length];
  return `<svg class="net" viewBox="0 ${box}" aria-hidden="true">
${y.map((v) => `<path d="M58 75L118 ${v}"/>`).join("")}<circle class="c2" cx="44" cy="75" r="26"/><text x="44" y="80" class="core">新語</text>
${links.map((t, i) => `<circle class="c1" cx="122" cy="${y[i]}" r="9"/><text x="140" y="${y[i] + 5}">${t}</text>`).join("")}
</svg>`;
};
const wayChart = (w) => {
  if (w.bars) return `<p class="fact-note">${w.bars.note}</p>${bars(w.bars.rows.map(([name, value], i) => ({ name, value, text: `${value}${w.bars.unit}`, cls: i === 0 ? "c1" : "is-weak" })), w.bars.max)}`;
  if (w.pairs) return `<p class="fact-note">${w.pairs.note}</p>${key([["c1", w.pairs.legend[0]], ["c2", w.pairs.legend[1]]])}${pairs(w.pairs.rows.map(([name, a, b]) => ({ name, values: [a, b], texts: [`${a} 点`, `${b} 点`] })), w.pairs.max)}`;
  return "";
};
const connectPage = () => story('<span class="keep">英単語は、<wbr>何とつなげると<wbr>覚えやすい？</span>', "つなげるのは、最初に言えるようになるための手助けです。残すのは、思い出す回数と、間隔でした。",
  `<section class="story-part">
<h2>つなげたあとが、いちばん大事。</h2>
<div class="fact-pair">
<div class="fact-card">
<p class="fact-lead">1 回言えたあとに思い出した人は、1 週間後に 73% を言えました。</p>
${bars(AFTER.map((a, i) => ({ name: a.name, value: a.rate, text: `${a.rate}%`, cls: i === 2 ? "c1" : "is-weak" })), 100)}
<p class="fact-text">音の似た言葉につなげた人は、言えるようになるのが早くなりました。でも、1 週間後の結果は同じでした。</p>
<p class="fact-note"><a href="https://doi.org/10.1016/j.jml.2012.02.004">Karpicke と Smith (2012)</a>。英語で育った大学生が、珍しい英単語を覚えた実験</p>
</div>
<div class="fact-card">
<p class="fact-lead">同じ 1 時間でも、思い出す方法のほうが、10 語ほど多く残りました。</p>
${bars(APP_TRIAL.map((a, i) => ({ name: a.name, value: a.words, text: `約 ${Math.round(a.words)} 語`, cls: i === 0 ? "is-weak" : "c1" })), 40)}
<p class="fact-text">つなげる工夫の上乗せは、約 25 語から 27 語へ。小さいけれど、足す意味はあります。</p>
<p class="fact-note"><a href="https://doi.org/10.1037/mac0000224">Potts ほか (2026)</a>。単語アプリの利用者 3,803 人。80 語を学び、6〜9 日後にテスト。「見るだけ」は、論文の平均から計算した値</p>
</div>
</div>
<p class="fact-so"><b>だから</b> つなげたら、すぐ隠して言う。ここまでを、ひと組にします。</p>
</section>
<section class="story-part">
<h2>つなぐ相手は、覚え具合で増やす。</h2>
<ol class="stages">
${STAGES.map((s) => `<li class="fact-card"><h3>${s.name}<small>${s.when}</small></h3>${net(s.links)}<p class="fact-text">${s.text}</p></li>`).join("\n")}
</ol>
<p class="fact-sub">この順番は、当サイトが研究の結果を組み合わせて作った考え方です。順番そのものの効果を確かめた研究は、見つけられませんでした。</p>
</section>
<section class="story-part">
<h2>8 つのつなげ方。</h2>
<div class="fact-pair">
${WAYS.map((w) => `<div class="fact-card way"><h3>${w.title}<small>${w.mark}</small></h3>${w.picture ? PICTURES[w.picture] : ""}${chain(w.chain)}<p class="fact-text">${w.text}</p>${wayChart(w)}<p class="fact-note"><a href="${w.url}">${w.source}</a></p></div>`).join("\n")}
</div>
<p class="fact-sub">どれも別々の研究なので、棒の長さをカードどうしで比べることはできません。</p>
</section>
<section class="story-part">
<h2>意味どうしを、つなぐ。</h2>
<div class="fact-pair">
<div class="fact-card">
<h3>1 つの語の中で</h3>
${chain([["c1", "on", "面にくっついている"], "→", ["c2", "on the wall", "壁に"], ["c2", "on Monday", "月曜日に"]])}
<p class="fact-text">いくつもの意味を、中心のイメージから広がるものとして覚えます。前置詞では、6 週間後の点が上がりました。</p>
${key([["c1", "教える前"], ["c2", "6 週間後"]])}
${pairs(PREPOSITIONS.map(([name, a, b]) => ({ name, values: [a, b], texts: [`${Math.round(a)} 点`, `${Math.round(b)} 点`] })), 100)}
<p class="fact-text">動詞では、訳と例文で覚えた人と、差がありませんでした。別の実験では、訳で習った人を上回ったのは、図に「どう広がるか」の説明も付けた人だけでした。</p>
<p class="fact-note"><a href="https://doi.org/10.20581/arele.23.0_153">長と川瀬 (2012)</a>。日本の大学生 133 人、in・on・at<br><a href="https://doi.org/10.15077/jjet.S45060">古荘 (2021)</a>。日本の大学生 32 人、動詞 22 語<br><a href="https://doi.org/10.24675/helesje.14.0_3">三ツ木と長嶋 (2015)</a>。日本の大学生 119 人、in・on・at。習った直後のテスト</p>
</div>
<div class="fact-card">
<h3>似た語の間で</h3>
${chain([["c1", "sound", "〜に聞こえる"], "↔", ["c2", "hear", "〜が聞こえる"]])}
<p class="fact-text">日本語の訳が同じ語は、取り違えます。「〜に聞こえた」と言いたい所で、正しい sound より、hear と書いた人のほうが多くいました。</p>
${bars(SOUND.map(([name, v], i) => ({ name, value: v, text: `約 ${v}%`, cls: i === 0 ? "c1" : "c2" })), 50)}
<p class="fact-text">違いを 1 行で読むだけで使い分けられるか、を確かめた研究は見つけられませんでした。読んだあとに、選ぶ練習が要ります。</p>
<p class="fact-note"><a href="https://koara.lib.keio.ac.jp/xoonips/modules/xoonips/detail.php?koara_id=KO90001001-20144215-0003">佐藤 (2014) の博士論文</a>。日本の大学生 319 人。割合は、当サイトが人数から計算した 3 問の平均</p>
</div>
</div>
<div class="fact-card">
<p class="fact-lead">2 つ目の意味は、ついでには覚えられません。</p>
<p class="fact-note">意味を 1 つずつカードで覚えて、1 週間後に書けた割合</p>
${bars(SECOND.map(([name, v], i) => ({ name, value: v, text: `${v}%`, cls: i === 2 ? "is-weak" : "c1" })), 100)}
<p class="fact-text">知っている語の別の意味でも、新しい語を 1 つ覚えるのと、同じくらい手間がかかりました。3 つの差は、たまたまでも出るくらいの大きさです。</p>
<p class="fact-note"><a href="https://doi.org/10.1017/S0272263124000317">González-Fernández と Webb (2024)</a>。スペインの大学生。カードで習った 36 人の値</p>
</div>
<p class="fact-so"><b>だから</b> アプリの単語の画面では、中心のイメージ・訳・例文を一緒に見せ、似た語には意味合いの違いを 1 行ずつ書いています。新しい単語では意味を 2 つまでにして、30 日後の復習で、似た語の中から選びます。<a href="../?page=map">意味の地図を開く</a></p>
</section>
<section class="story-part">
<h2>逆効果になりやすい、つなげ方。</h2>
<div class="fact-card">
<p class="fact-lead">同じ分類の新しい語をまとめると、取り違えが増えました。</p>
<div class="fact-two is-wide">
<div><b>別の語と取り違えた</b>${bars(MIXED.wrong.map(([name, v], i) => ({ name, value: v, text: `${v}%`, cls: i === 0 ? "c2" : "is-weak" })), 25)}</div>
<div><b>正しく言えた</b>${bars(MIXED.right.map(([name, v]) => ({ name, value: v, text: `${v}%`, cls: "is-weak" })), 25)}</div>
</div>
<p class="fact-text">この実験では、正しく言えた割合はほぼ同じでした。ほかの研究では、差が出たものも、出なかったものもあります。それでも、日本の大学生 543 人への調査では、64% が「意味でまとめると覚えやすい」と思っていました。</p>
<p class="fact-note"><a href="https://doi.org/10.1017/S0272263118000219">Nakata と Suzuki (2019)</a>。日本の大学生 116 人の 1 週間後のテスト。取り違えは、続けて練習した 62 人の値<br><a href="https://doi.org/10.7820/vli.v06.1.Ishii">Ishii (2017)</a>。調査の紹介</p>
</div>
<div class="fact-pair">
<div class="fact-card">
<h3>気をつける</h3>
${chain([["c2", "import", "輸入する"], "＋", ["c2", "export", "輸出する"]])}
<p class="fact-text">どちらも初めての語なら、同じ日に覚えません。片方を言えるようになってから、もう片方を足します。</p>
<p class="fact-note">反対の意味の語を習った 1 週間後に、48 語のうち意味を書けた数</p>
${bars(OPPOSITE.map(([name, v], i) => ({ name, value: v, text: `${v} 語`, cls: i === 0 ? "c2" : "c1" })), 48)}
<p class="fact-text">関連する語を図にたくさん書く方法も、初級者 778 人の実験では、訳をくり返す方法に負けました。</p>
<p class="fact-note"><a href="https://lrr.modares.ac.ir/article_6368_en.html">Sotoudehnama と Morsali (2015)</a>。イランの成人 120 人<br><a href="https://doi.org/10.1111/j.1540-4781.2006.00394.x">Sagarra と Alba (2006)。要旨で確認</a></p>
</div>
<div class="fact-card">
<h3>これは大丈夫</h3>
${chain([["c1", "start", "もう知っている"], "→", ["c2", "commence", "開始する"]])}
<p class="fact-text">似た意味でも、もう知っている語に足すのは別の話です。日本の大学生の実験では、知っている類義語がある語のほうが、一緒に使う語まで思い出しやすくなっていました。</p>
<p class="fact-note"><a href="https://doi.org/10.64152/10125/66814">Webb (2007)</a>。日本の大学生 84 人。差は小さめ</p>
</div>
</div>
<p class="fact-so"><b>だから</b> アプリの新しい単語の画面では、似た意味・反対の意味・つづりの似た語は、もう覚えた語だけを出します。</p>
</section>
<section class="story-part">
<h2><span lang="en">reject</span> で、やってみる。</h2>
<ol class="try">
${TRY.map((t) => `<li><b>${t.when}</b><p>${t.text}</p></li>`).join("\n")}
</ol>
<p class="fact-so"><b>だから</b> 復習の日はアプリに任せて、つなげることと、言うことに集中します。</p>
</section>`,
  `<a class="cta" href="../">今日の分を始める${arrow}</a><a class="cta is-sub" href="../guide/word-parts/">語の部品を見る${arrow}</a>`);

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

// どのページにも要るもの: 頭の部分、サイトの上の帯、AI に聞くリンク
const upTo = (path) => "../".repeat(path.split("/").length - 1);

const headOf = ({ path, title, description, type, jsonLd, image = "og.png" }, styles) => {
  const up = upTo(path);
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
${styles}
<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll("<", "\\u003c")}</script>
</head>`;
};

const siteHeader = (up) => `<header class="site-header">
<a class="brand" href="${up}"><span class="brand-mark" aria-hidden="true">E</span><span><span lang="ang">Engle</span> 英単語</span></a>
<nav class="site-nav" aria-label="メニュー">
${MENU.map(([key, label, href]) => `<a href="${up}${href}"${key === "guide" ? ' aria-current="page"' : ""}>${label}</a>`).join("\n")}
</nav>
<a class="header-icon" href="${up}?page=settings" aria-label="設定">${icon(22, 2, '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')}</a>
<a class="repo-link" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHubリポジトリを開く（新しいタブ）">${icon(18, 2, '<path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/>')}<span>GitHub</span>${icon(14, 2, '<path d="M7 17L17 7"/><path d="M8 7h9v9"/>')}</a>
</header>`;

const askAi = ({ path, title }) => `<div class="ask-ai"><span>${icon(18, 2, '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10.5h7"/>')}このページを AI に聞く</span>${aiLinks(pagePrompt(title, SITE + path)).map(([name, to]) => `<a href="${esc(to)}" target="_blank" rel="noopener noreferrer">${name}</a>`).join("")}</div>`;

function page(p) {
  const up = upTo(p.path);
  return `${headOf(p, `<link rel="stylesheet" href="${up}guide/guide.css">`)}
<body>
${siteHeader(up)}
<main${p.mainClass ? ` class="${p.mainClass}"` : ""}>
${p.body}
${askAi(p)}
</main>
</body>
</html>
`;
}

// 画面いっぱいの地図のページ。上の帯は、欄のいちばん下に置く。
// map.js は、色と大きさを CSS から読む。Safari は type="module" のスクリプトを CSS が届く前に走らせることがあるので、CSS を待つふつうのスクリプトから呼ぶ
function mapPage(p) {
  const styles = `<link rel="stylesheet" href="world.css">
<link rel="modulepreload" href="map.js">
<link rel="modulepreload" href="shapes.js">
<link rel="modulepreload" href="text.js">
<link rel="preload" href="data.json" as="fetch" crossorigin>
<link rel="preload" href="../maps/world.json" as="fetch" crossorigin>`;
  return `${headOf(p, styles)}
<body>
<main>
${p.body.replace("{site}", () => `${askAi(p)}\n${siteHeader(upTo(p.path))}`)}
</main>
<script>import("./map.js")</script>
</body>
</html>
`;
}

const INDEX = {
  title: "英語の読み物: 学び方と、英語の背景ガイド",
  description: "何語覚えればよいか、日本人がつまずきやすい所、発音の進め方など、学ぶ前に知っておくと楽なことと、つづりや不規則動詞の「なぜ」に答える英語の背景ガイドの一覧です。",
  updated: "2026-12-24",
};

const card = (href, art, title, note) => `<li><a class="fact-card" href="${href}">${art}<strong>${esc(title)}</strong><small>${esc(note)}</small></a></li>`;
const pageCard = (r) => card(`../${r.slug}/`, `<svg class="mini" viewBox="0 0 200 84" aria-hidden="true">${r.art}</svg>`, r.title, r.note);
// 章の絵は 1200 x 480。札では、ほかの小さな絵と同じ枠に、はみ出す分を切って収める
const chapterCard = (c) => card(`${c.slug}/`, c.art.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" '), c.title, c.question);

export function renderGuide({ chapters, sources, extra }, pages = [...extra, ...loadPages()]) {
  const files = new Map();
  const listed = [...BEFORE, HISTORY].map((r) => r.slug);
  const slugs = pages.map((p) => p.slug);
  for (const slug of slugs) if (!listed.includes(slug)) throw new Error(`reading-cards.mjs: 読み物の目次に ${slug} がありません`);
  for (const slug of listed) if (!slugs.includes(slug)) throw new Error(`reading-cards.mjs: ${slug} というページはありません`);

  files.set("guide/index.html", page({
    ...INDEX,
    path: "guide/",
    type: "website",
    jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: INDEX.title, description: INDEX.description, url: `${SITE}guide/`, inLanguage: "ja" },
    mainClass: "story",
    body: `<h1>読み物</h1>
<section class="readings">
<h2>学ぶ前に、知っておくと楽なこと</h2>
<ul class="readings-cards">
${BEFORE.map(pageCard).join("\n")}
</ul>
</section>
<section class="readings">
<h2>英語の背景: なぜ、そうなっている？</h2>
<ul class="readings-cards">
${[pageCard(HISTORY), ...chapters.map(chapterCard)].join("\n")}
</ul>
</section>`,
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
      body: `<p class="crumb"><a href="../">読み物</a> / 背景ガイド ${i + 1} 章</p>
${c.art}
<h1>${esc(c.title)}</h1>
<p class="question">${esc(c.question)}</p>
${c.html}
${related}
<section class="sources"><h2>出典</h2><dl>
${[...c.used].map((k) => `<dt><a href="${sources[k].url}">${esc(sources[k].text)}</a></dt><dd>${c.cites.map((x, i) => [i + 1, ...x.split(" ")]).filter(([, key]) => key === k).map(([n, , at]) => `<span id="s${n}"><b>${n}</b> ${at ? `${at.replace("-", "〜")} ページ` : sources[k].at ?? "ページ番号なし"}</span>`).join("")}</dd>`).join("\n")}
</dl><p>ページは、印刷された番号です。本文は出典をもとに書き下ろしたもので、「学習に使うと」と「確かめる」は当サイトが作りました。</p></section>
<nav class="pager" aria-label="前後の章">${link(chapters[i - 1], "前の章")}${link(chapters[i + 1], "次の章")}</nav>`,
    }));
  });

  for (const p of pages) {
    for (const [name, text] of Object.entries(p.files ?? {})) files.set(`${p.slug}/${name}`, text);
    files.set(`${p.slug}/index.html`, (p.full ? mapPage : page)({
      path: `${p.slug}/`,
      title: p.title,
      description: p.description,
      type: "article",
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
  const urls = [["", newest([...chapters, ...pages])], ...pages.map((p) => [`${p.slug}/`, p.updated]), ["guide/", newest([INDEX, ...chapters, ...pages])], ...chapters.map((c) => [`guide/${c.slug}/`, c.updated])];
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
    files.set("guide/guide.css", ["tokens.css", "guide/guide.css", "guide/chapter.css", "story.css", "mouth.css", "core-image.css", "guide/pages.css", "guide/readings.css", "charts.css"].map((f) => readFileSync(join(ROOT, "src", f), "utf8")).join("\n"));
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
