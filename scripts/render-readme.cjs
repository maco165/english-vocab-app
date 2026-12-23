// README の看板 (docs/images/banner-*.png) と、画面の写真を作る。
// 使い方 (字体を読むので、ネットワークが要る): 先に npm run build と npm run preview を動かしておき、
//   NODE_PATH=<playwright のある node_modules> node scripts/render-readme.cjs http://localhost:4173/english-vocab-app/
const { readFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");
const { chromium } = require("playwright");

const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "docs/images");
const SITE = process.argv[2];
const DAY = 86400000;

const block = (kind, en, ja) => `<span class="part ${kind}"><b>${en}</b>${ja}</span>`;
const row = (color, en, ja, when) => `<li><i style="background:var(${color})"></i><b>${en}</b>${ja}<small>${when}</small></li>`;
const banner = (theme) => `<!doctype html><html lang="ja" data-theme="${theme}"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@700;800&family=Zen+Maru+Gothic:wght@500;700&display=swap" rel="stylesheet">
<style>${readFileSync(join(ROOT, "src/tokens.css"), "utf8")}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:360px;padding:0 64px;display:flex;align-items:center;justify-content:space-between;background:var(--bg);color:var(--text);font-family:var(--font-jp)}
.lead{font-size:19px;color:var(--text-muted)}
h1{display:flex;align-items:center;gap:20px;margin:18px 0 22px;font-size:54px;line-height:1.2}
h1 span{font-family:var(--font-en);font-weight:800}
.mark{width:64px;height:64px;border-radius:18px;background:var(--accent);color:var(--surface);font-size:40px;line-height:64px;text-align:center}
.say{font-size:24px;line-height:1.7;color:var(--text-sub)}
.card{width:500px;padding:26px 28px 14px;background:var(--surface);border:2px solid var(--border);border-radius:28px}
.head{display:flex;align-items:baseline;gap:14px;font-size:19px}
.head b{font-family:var(--font-en);font-size:32px;font-weight:800}
.build{display:flex;align-items:center;gap:12px;margin:18px 0 16px;font-size:18px;font-weight:700}
.part{padding:6px 18px 8px;border:2px solid var(--chart-1);border-radius:14px;font-size:14px;font-weight:500;text-align:center}
.part b{display:block;font-family:var(--font-en);font-size:22px;font-weight:800}
.prefix{border-color:var(--chart-3)}
ul{list-style:none}
li{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--border);font-size:17px}
li i{width:11px;height:11px;border-radius:50%}
li b{font-family:var(--font-en);font-weight:800}
li small{margin-left:auto;font-size:15px;color:var(--text-muted)}
</style></head><body>
<div><p class="lead">英単語と文法の、無料の学習サイト</p>
<h1><span class="mark">E</span><span>Engle</span>英単語</h1>
<p class="say">語源とつながりで、約 6,000 語を覚える。<br>記録は、ブラウザの中だけに残ります。</p></div>
<div class="card"><p class="head"><b>transport</b>輸送する</p>
<p class="build">${block("prefix", "trans-", "向こうへ")}＋${block("root", "port", "運ぶ")}→ 向こうへ運ぶ</p>
<ul>${row("--chart-1", "support", "支援する", "覚えた")}${row("--chart-2", "report", "報告する", "次は 3 日後")}</ul></div>
</body></html>`;

// 見本の記録: 昨日まで 11 週間続けた人。毎日 5 語を始め、復習の日にちょうど答えている
function sample(ids) {
  const results = [];
  ids.forEach((wordId, i) => {
    const start = 78 - Math.floor(i / 5);
    [0, 1, 4, 11, 25, 55].forEach((k) => {
      if (start - k >= 1) results.push({ wordId, isCorrect: true, timestamp: Date.now() - (start - k) * DAY + i * 1000 });
    });
  });
  return results.sort((a, b) => a.timestamp - b.timestamp);
}

const PHONE = { width: 390, height: 844 };
// [ファイル名, 開く先, 大きさ, 上に出す所]
const SHOTS = [
  ["home-phone", "", PHONE],
  ["word-phone", "?word=transport", PHONE, ".word-card"],
  ["talk-phone", "?talk=2", PHONE],
  ["grammar-phone", "?page=grammar", PHONE, ".grammar-focus"],
  ["sounds-phone", "?page=sounds", PHONE],
  ["countries-phone", "countries/", PHONE, "h2:has-text('教室の外で触れる量')"],
  ["connect-pc", "connect/", { width: 1280, height: 800 }],
];

(async () => {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const theme of ["light", "dark"]) {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 360 }, deviceScaleFactor: 2 });
    await tab.setContent(banner(theme), { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: join(OUT, `banner-${theme}.png`) });
  }
  const words = JSON.parse(readFileSync(join(ROOT, "src/data/words.generated.json"), "utf8")).words;
  const ids = words.filter((w) => w.cefr === "A1").sort((a, b) => a.order - b.order).slice(0, 380).map((w) => w.id);
  for (const [name, path, viewport, top] of SHOTS) {
    const tab = await browser.newPage({ viewport, deviceScaleFactor: 2 });
    await tab.addInitScript((results) => {
      localStorage.setItem("vocab-quiz-results", JSON.stringify(results));
      localStorage.setItem("vocab-settings", JSON.stringify({ path: "talk", aim: "speak" }));
    }, sample(ids));
    await tab.goto(SITE + path, { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    if (top) {
      await tab.locator(top).first().evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 24));
      await tab.waitForTimeout(300);
    }
    await tab.screenshot({ path: join(OUT, `${name}.png`) });
  }
  await browser.close();
})();
