// ガイドの章ごとの共有用の画像 (public/og/<章>.png、1200x630) を、guide/art の絵と題から作る。
// 使い方 (字体を読むので、ネットワークが要る):
//   NODE_PATH=<playwright のある node_modules> node scripts/render-og.cjs
const { readFileSync, readdirSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");
const { chromium } = require("playwright");

const ROOT = join(__dirname, "..");
const css = readFileSync(join(ROOT, "src/tokens.css"), "utf8");
const page = (art, title) => `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@800&family=Zen+Maru+Gothic:wght@700&display=swap" rel="stylesheet">
<style>${css} body{margin:0;width:1200px;height:630px;background:var(--surface);color:var(--text);font-family:var(--font-jp);font-weight:700}
svg{display:block;width:1200px;height:480px}.t{font-family:var(--font-en);font-weight:800}
p{margin:0;height:150px;padding:0 48px;display:flex;align-items:center;justify-content:space-between;font-size:46px}
small{font-size:28px;color:var(--accent);white-space:nowrap}small b{font-family:var(--font-en)}</style></head>
<body>${art}<p>${title}<small><b>Engle</b> 英単語</small></p></body></html>`;

(async () => {
  mkdirSync(join(ROOT, "public/og"), { recursive: true });
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const file of readdirSync(join(ROOT, "guide")).filter((f) => f.endsWith(".md"))) {
    const slug = file.replace(/^\d+-|\.md$/g, "");
    const title = /^title: (.*)$/m.exec(readFileSync(join(ROOT, "guide", file), "utf8"))[1];
    await tab.setContent(page(readFileSync(join(ROOT, "guide/art", `${slug}.svg`), "utf8"), title), { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: join(ROOT, "public/og", `${slug}.png`) });
  }
  await browser.close();
})();
