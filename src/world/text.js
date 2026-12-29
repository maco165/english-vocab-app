// 世界のことば地図の、数字と文。ページを書き出すとき (scripts/world-page.mjs) と、ブラウザの中 (map.js) の両方で使う

// 地図で色を付ける言語 (world.css の --en など)。ほかの言語は、どれも同じ灰色にする
export const COLORED = ["en", "es", "pt", "fr", "ar", "ru", "zh", "hi"];
export const colorOf = (id) => (COLORED.includes(id) ? id : "none");

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const pct = (n) => (n < 10 ? n.toFixed(1).replace(/\.0$/, "") : String(Math.round(n)));

// 英語を話す人の割合。推計の値には「約」、読み書きのできる人を数えた値には「読み書き」を、どこに出すときも付ける
export const englishOf = ({ english: { percent, survey, write } }) =>
  percent === null ? "資料なし" : `${write ? "読み書き " : survey ? "" : "約 "}${pct(percent)}%`;

export const oneIn = (p) => {
  if (p >= 95) return "ほとんど全員";
  return p >= 30 ? `10 人に約 ${Math.round(p / 10)} 人` : `約 ${Math.round(100 / p)} 人に 1 人`;
};

// 長い国名は、「・」の後ろで行を分ける
const breakable = (name) => esc(name).replaceAll("・", "・<wbr>");

/* ---------- 国を探す ---------- */
// ひらがな・カタカナ・全角と半角・「・」の有無を区別しない
export const searchKey = (s) =>
  s.normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[\s・]/g, "");

// 0 は当てはまらない。大きいほど先に出す
export const match = (query, name, language) => {
  const q = searchKey(query);
  if (!q) return 1;
  if (searchKey(name).startsWith(q)) return 3;
  if (searchKey(name).includes(q)) return 2;
  return searchKey(language).startsWith(q) ? 1 : 0;
};

/* ---------- 国を押したときの欄 ---------- */
// 推計があるのに載せない理由 (data/country_languages.csv の unused)
const WHY = {
  literacy: "推計はありますが、どの言語かを問わず、読み書きのできる人の割合から作った値なので、載せていません。",
  count: "推計はありますが、いつ、だれを数えたか分からない人数なので、載せていません。",
  doubt: "推計はありますが、元の表の注と食い違うので、載せていません。",
  empty: "定住する人がいない所です。",
};

const person = (x) =>
  `<circle cx="${x}" cy="6" r="4.6"/><path d="M${x - 6.5} 27v-7.5a6.5 6.5 0 0 1 13 0V27a1.5 1.5 0 0 1-1.5 1.5h-10a1.5 1.5 0 0 1-1.5-1.5z"/>`;
const PEOPLE = Array.from({ length: 10 }, (_, i) => person(9 + i * 18)).join("");

const mark = (cls, percent, label) => `<b class="${cls}" style="left:${percent}%"><span>${label} ${pct(percent)}%</span></b>`;

function englishPart(c, { surveys, japan, share }) {
  const { percent, survey, note, write, why } = c.english;
  if (percent === null) {
    return `<section class="eng nodata"><h3>英語を話す人</h3><strong>資料なし</strong><p class="src">${WHY[why] ?? "国全体を調べた値が見つかりませんでした。"}</p></section>`;
  }
  const s = surveys[survey];
  const source = s
    ? `${esc(s.who)}${write ? "。話せるかは調べていません" : ""}。<a href="${esc(s.url)}">${esc(s.name)}</a>（${esc(s.year)} 年）`
    : "Unicode CLDR の推計。母語の人も入ります。いつ、どう数えたかは分かりません";
  return `<section class="eng"><h3>${write ? "英語の読み書きができる人" : "英語を話す人"}<span class="kind${s ? "" : " is-rough"}">${s ? "調査" : "推計"}</span></h3>
<div class="big"><span class="n">${s ? "" : "<small>約</small>"}${pct(percent)}<small>%</small></span><span class="who"><svg viewBox="0 0 180 29" aria-hidden="true"><defs><clipPath id="part"><rect width="${percent * 1.8}" height="29"/></clipPath></defs><g class="off">${PEOPLE}</g><g clip-path="url(#part)">${PEOPLE}</g></svg>${oneIn(percent)}</span></div>
<div class="track" aria-hidden="true"><i style="width:${percent}%"></i>${c.id === "JP" ? "" : mark("is-left", japan, "日本")}${mark("", share, "世界")}</div>
<p class="src">${source}。${note ? `${esc(note)}。` : ""}数え方は国ごとに違うので、比べるときは目安です。</p></section>`;
}

export function countryPanel(c, data) {
  const { languages } = data;
  const rows = c.spoken.map(([id, percent, official]) => {
    const english = id === "en" ? c.english : {};
    const tags = [official && "公用語", english.write && "読み書き"].filter(Boolean).map((t) => `<span class="tag">${t}</span>`).join("");
    const rough = id === "en" && !english.survey;
    return `<li class="row" style="--c:var(--${colorOf(id)})"><span class="nm">${esc(languages[id])}${tags}</span><span class="bar" aria-hidden="true"><i style="width:${Math.max(1.5, percent)}%"></i></span><span class="v">${rough ? "約 " : ""}${pct(percent)}%</span></li>`;
  });
  // 英語だけは、あとから習った人も数えるので、地図の色にした言語 (main) より上に来ることがある
  const first = c.spoken[0]?.[0] === c.main ? "いちばん話されている言語は" : "おもな言語は";
  return `<div class="head"><h2 tabindex="-1" id="name">${breakable(c.name)}</h2><button class="x" id="close" aria-label="世界全体に戻る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
${c.main ? `<p class="lead">${first}、${esc(languages[c.main])}</p>` : ""}
${englishPart(c, data)}
<section class="lang"><h3>話されている言語</h3>
${rows.length ? `<ul>${rows.join("")}</ul>` : "<p>資料がありません。</p>"}
<p class="note">英語のほかの割合は、おもに Unicode CLDR の推計です。母語の人だけの値と、あとから習った人も入れた値が混ざり、古い値もあります。1 人がいくつも話すので、足すと 100% を超えることがあります。</p></section>`;
}
