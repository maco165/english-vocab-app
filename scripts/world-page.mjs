// 世界のことば地図 (/world-map/) を組み立てる。書き出すのは build-guide.mjs。
// 地図と操作は src/world/map.js がブラウザで動かし、ここでは、動く前から読める文・一覧・出典を HTML にする。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO } from "../src/data/menu.js";
import { colorOf, englishOf, esc, oneIn, pct } from "../src/world/text.js";

const SRC = join(import.meta.dirname, "../src");
const read = (path) => readFileSync(join(SRC, path), "utf8");

const link = (href, text) => `<a href="${href}">${text}</a>`;
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const CLOSE = icon('<path d="M6 6l12 12M18 6L6 18"/>');

const RANK = 10; // 世界の言語は、10 位までと日本語を出す

export function worldPage({ languages, surveys, speakers, countries }) {
  const people = countries.reduce((sum, c) => sum + c.population, 0);
  const shareOf = (million) => (million * 1e8) / people; // 100 万人 → 世界の人口に占める %
  const english = speakers.find((s) => s.language_id === "en");
  const share = shareOf(english.total);
  const japan = countries.find((c) => c.id === "JP").english.percent;
  const learned = (english.total - english.native) / english.total;

  const most = speakers[0].total;
  const bar = (cls, million) => (million ? `<i${cls} style="width:${((million / most) * 100).toFixed(1)}%"></i>` : "");
  const speakerRow = ({ language_id: id, native, total }) =>
    `<li><button class="row" data-language="${id}" aria-pressed="false" style="--c:var(--${colorOf(id)})"><span class="nm"><i class="swatch"></i>${esc(languages[id])}</span><span class="bar" aria-hidden="true">${bar("", native)}${bar(' class="is-learned"', total - native)}</span><span class="v">${pct(shareOf(total))}%</span></button></li>`;
  const listed = speakers.filter((s, i) => i < RANK || s.language_id === "ja");

  const countryRow = (c) =>
    `<li><button data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(languages[c.main] ?? "")}</small><span class="num${c.english.percent === null ? " no-data" : ""}">${englishOf(c)}</span></button></li>`;

  const surveyed = countries.filter((c) => c.english.survey).length;
  const written = countries.filter((c) => c.english.write).length;
  const others = countries.filter((c) => c.others).length;
  const rough = countries.filter((c) => c.english.percent !== null && !c.english.survey).length;

  const html = `<canvas id="map" tabindex="0" role="img" aria-busy="true" aria-label="世界地図。矢印キーで動かせます。国は「国を探す」から選べます。"></canvas>
<p class="sr" id="say" role="status"></p>
<div class="top">
<a class="pill" href="../guide/" aria-label="読み物へ戻る">${icon('<path d="M15 5l-7 7 7 7"/>')}<span>読み物</span></a>
<div class="seg" role="group" aria-label="地図の色分け"><button id="byLang" aria-pressed="true">言語</button><button id="byEn" aria-pressed="false">英語の普及率</button></div>
<button class="pill" id="open" aria-label="国を探す">${icon('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<span>国を探す</span></button>
</div>
<p class="hint" id="hint">国を押すと、言語と英語の割合が出ます</p>
<div class="legend" id="legend" role="img" aria-label="色が濃いほど、英語を話す人の割合が高い。斜線は資料なし" hidden><span class="num">0%</span><span class="ramp">${[0, 1, 2, 3, 4].map((i) => `<i style="background:var(--r${i})"></i>`).join("")}</span><span class="num">100%</span><i class="blank"></i><span>資料なし</span></div>
<div class="chip" id="chip" hidden><span></span><button class="x" aria-label="強調をやめる">${CLOSE}</button></div>
<div class="zoom" role="group" aria-label="地図の大きさ">
<button id="plus" aria-label="広げる">${icon('<path d="M12 5v14M5 12h14"/>')}</button>
<button id="minus" aria-label="縮める">${icon('<path d="M5 12h14"/>')}</button>
<button id="all" aria-label="世界全体を見る">${icon('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 2.6 3.6 5.4 3.6 8.5s-.6 5.9-3.6 8.5c-3-2.6-3.6-5.4-3.6-8.5s.6-5.9 3.6-8.5z"/>')}</button>
</div>
<section class="panel" id="panel" aria-label="言語の割合">
<button class="grab" id="grab" aria-label="一覧を広げる" aria-expanded="false"></button>
<div class="scroll" id="scroll"><div id="in">
<div id="country" hidden></div>
<div id="world">
<h1><span>世界の${oneIn(share).replace("に 1 人", "に 1 人が、")}</span><span>英語を話す</span></h1>
<p class="lead"><span>そのうち約 4 人に ${Math.round(learned * 4)} 人は、</span><span>あとから習った人です。</span></p>
<noscript><p class="note">地図を動かすには、JavaScript を有効にしてください。</p></noscript>
<div class="cap"><span>世界の人口のうち（推計）</span><span class="key"><i></i><span>母語</span><i></i><span>あとから習った</span></span></div>
<ol class="list">
${listed.map(speakerRow).join("\n")}
</ol>
<div class="note">
<p>言語を押すと、その言語が話される国だけに色が付きます。1 人がいくつも話すので、全部を足すと 100% を超えます。中国語は広東語などを除いた人数、アラビア語は、学校で習う標準語の人数です。</p>
<h2>数字の出どころ</h2>
<ul>
<li>世界の割合: ${link("https://en.wikipedia.org/wiki/List_of_languages_by_total_number_of_speakers", "Ethnologue 2026 の人数（ウィキペディアの一覧）")}を、世界の人口 ${(people / 1e8).toFixed(1)} 億人で割りました。</li>
<li>国ごとの英語の割合: ${surveyed} の国と地域は、国勢調査や、国・大学などの調査の値です。そのうち ${written} は、話せるかを調べた値が見つからないので、読み書きのできる人の割合です。ほかの ${rough} は ${link("https://github.com/unicode-org/cldr", "Unicode CLDR")} の推計で、数字の前に「約」を付けました。どちらも無い所は「資料なし」です。数え方は国ごとに違います。</li>
<li>英語のほかの言語の割合: ${others} の国と地域は、国勢調査などの値です。ほかは「約」を付けた推計で、おもに Unicode CLDR、スペイン語の多くは ${link("https://cvc.cervantes.es/lengua/anuario/anuario_26/moreno-alvarez/cuadros.htm", "セルバンテス協会")} の値です。1 つの国に、多い順に 6 つまで出しました。1% に満たない言語、日本語の呼び名を決められなかった言語、ほかの資料と大きく食い違う値は載せていません。</li>
<li>「公用語」の印: 国全体での公用語に付けました。法律で決めていない、事実上のものも入ります。</li>
<li>国ごとの人口: Unicode CLDR の推計です。</li>
<li>地図: ${link("https://www.naturalearthdata.com/", "Natural Earth")} の、日本の立場で国境を引いた版です。</li>
<li>${link(`${REPO}/blob/main/data/LICENSE-world.md`, "変えた点とライセンス")}</li>
</ul>
</div>
{site}
</div>
</div></div>
</section>
<dialog id="find" aria-label="国を探す">
<div class="ask"><label class="sr" for="q">国や言語の名前</label><input id="q" type="search" placeholder="国や言語の名前" autocomplete="off" enterkeyhint="search"><button class="x" id="shut" aria-label="閉じる">${CLOSE}</button></div>
<div class="find-body" id="find-body">
<p><span>国と地域（人口の多い順）</span><span>英語</span></p>
<p id="no-hit" hidden>見つかりませんでした。別の名前で試してください。</p>
<ul class="hits" id="hits">
${countries.map(countryRow).join("\n")}
</ul>
</div>
</dialog>
<div class="tip" id="tip" hidden></div>`;

  return {
    slug: "world-map",
    title: "世界のことば地図",
    description: `世界地図の国を押すと、話されている言語と、英語を話す人の割合が出ます。世界で話す人の多い言語の割合と、${surveyed} の国と地域の調査の値も載せています。`,
    updated: "2026-12-29",
    full: true, // 上の帯と余白のある枠に入れず、画面いっぱいに出す
    html,
    files: {
      "data.json": JSON.stringify({ languages, surveys, share, japan, countries }),
      "world.css": `${read("tokens.css")}\n${read("world/world.css")}`,
      ...Object.fromEntries(["map.js", "shapes.js", "text.js"].map((f) => [f, read(`world/${f}`)])),
    },
  };
}
