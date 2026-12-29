// 世界のことば地図の、数字と文。ページを書き出すとき (scripts/world-page.mjs) と、ブラウザの中 (map.js) の両方で使う

// 地図で色を付ける言語 (world.css の --en など)。ほかの言語は、どれも同じ灰色にする
export const COLORED = ["en", "es", "pt", "fr", "ar", "ru", "zh", "hi"];
const base = (id) => id.split("-")[0]; // 標準中国語 (zh-cmn) は、色と強調では中国語 (zh) と同じに扱う
export const colorOf = (id) => (COLORED.includes(base(id)) ? base(id) : "none");

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const pct = (n) => (n < 10 ? n.toFixed(1).replace(/\.0$/, "") : String(Math.round(n)));

// 割合。推計の値には「約」、読み書きのできる人を数えた値には「読み書き」を、どこに出すときも付ける
const shareOf = (percent, { survey, write }) => (percent === null ? "資料なし" : `${write ? "読み書き " : survey ? "" : "約 "}${pct(percent)}%`);
export const englishOf = ({ english }) => shareOf(english.percent, english);

// 言語を強調したとき、薄い色を付ける国。10% 以上の人が話す所
const percentOf = (c, language) => c.spoken.find(([id]) => base(id) === language)?.[1];
export const speaks = (c, language) => percentOf(c, language) >= 10;

// 地図の名札に出す割合。幅が狭いので「読み書き」は省く (国を押すと出る)
export const tagOf = (c, language) => (language === "en" ? englishOf(c) : shareOf(percentOf(c, language), { survey: c.others })).replace(/読み書き| /g, "");

// 英語の普及率の色。20% ごとに 1 段 (world.css の --r0〜--r4)
export const stepOf = (percent) => Math.min(4, Math.floor(percent / 20));

export const oneIn = (p) => {
  if (p >= 95) return "ほとんど全員";
  return p >= 30 ? `10 人に約 ${Math.round(p / 10)} 人` : `約 ${Math.round(100 / p)} 人に 1 人`;
};

// 長い名前は、「・」の後ろか「（」の前で行を分ける
const breakable = (name) => esc(name).replaceAll("・", "・<wbr>").replaceAll("（", "<wbr>（");

/* ---------- 国を探す ---------- */
// ひらがな・カタカナ・全角と半角・「・」の有無を区別しない
export const searchKey = (s) =>
  s.normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[\s・]/g, "");

// 漢字の名前は、読みでも探せるようにする。上から順に置きかえる
const READING = {
  合衆国領有: "ガッシュウコクリョウユウ", 小離島: "ショウリトウ", 首長国: "シュチョウコク", 共和国: "キョウワコク", 自治区: "ジチク", 民主: "ミンシュ", 連邦: "レンポウ",
  日本: "ニホン", 中国: "チュウゴク", 韓国: "カンコク", 朝鮮: "チョウセン", 台湾: "タイワン", 香港: "ホンコン", 広東: "カントン", 赤道: "セキドウ", 中央: "チュウオウ", 極南: "キョクナン",
  米領: "ベイリョウ", 英領: "エイリョウ", 仏領: "フツリョウ", 地域: "チイキ", 諸島: "ショトウ", 南部: "ナンブ", 英: "エイ",
  東: "ヒガシ", 西: "ニシ", 南: "ミナミ", 北: "キタ", 島: "トウ", 国: "コク", 洋: "ヨウ", 語: "ゴ", 及: "オヨ",
};
export const reading = (key) => Object.entries(READING).reduce((s, [word, kana]) => s.replaceAll(word, kana), key);
const OTHER = { アメリカ: "米国", イギリス: "英国" };

const keys = (s) => [searchKey(s), reading(searchKey(s))];
export const keysOf = (name, language) => ({ names: [...keys(name), OTHER[name] ?? ""], languages: keys(language) });

// 0 は当てはまらない。大きいほど先に出す
export const match = (query, { names, languages }) => {
  const q = searchKey(query);
  if (!q) return 1;
  if (names.some((n) => n.startsWith(q))) return 3;
  if (names.some((n) => n.includes(q))) return 2;
  return languages.some((l) => l.startsWith(q)) ? 1 : 0;
};

/* ---------- 国を押したときの欄 ---------- */
// 推計があるのに載せない理由 (data/country_languages.csv の unused)
const WHY = {
  literacy: "推計はありますが、話せる人でなく、読み書きのできる人の割合から作った値なので、載せていません。",
  count: "推計はありますが、いつ、だれを数えたか分からない人数なので、載せていません。",
  doubt: "推計はありますが、元の表の注や国の調査と食い違うか、根拠が書かれていないので、載せていません。",
  empty: "定住する人がいない所です。",
};

const person = (x) =>
  `<circle cx="${x}" cy="6" r="4.6"/><path d="M${x - 6.5} 27v-7.5a6.5 6.5 0 0 1 13 0V27a1.5 1.5 0 0 1-1.5 1.5h-10a1.5 1.5 0 0 1-1.5-1.5z"/>`;
const PEOPLE = Array.from({ length: 10 }, (_, i) => person(9 + i * 18)).join("");

const mark = (cls, percent, label) => `<b class="${cls}" style="left:${percent}%"><span>${label} ${pct(percent)}%</span></b>`;

function englishPart(c, { surveys, japan, share }) {
  const { percent, survey, note, write, why } = c.english;
  if (percent === null) {
    return `<section class="eng nodata"><h3>英語を話す人</h3><strong>資料なし</strong><p class="src">${WHY[why] ?? (c.spoken.length ? "国全体を調べた値が見つかりませんでした。" : WHY.empty)}</p></section>`;
  }
  const s = surveys[survey];
  const source = s
    ? `${esc(s.who)}${write ? "。話せるかは調べていません" : ""}。<a href="${esc(s.url)}">${esc(s.name)}</a>（${esc(s.year)} 年）`
    : "Unicode CLDR の推計。母語の人も入ります。もとの調査や年が書かれていないものが多く、確かさは国ごとに違います";
  return `<section class="eng"><h3>${write ? "英語の読み書きができる人" : "英語を話す人"}<span class="kind${s ? "" : " is-rough"}">${s ? "調査" : "推計"}</span></h3>
<div class="big"><span class="n">${s ? "" : "<small>約</small>"}${pct(percent)}<small>%</small></span><span class="who"><svg viewBox="0 0 180 29" aria-hidden="true"><defs><clipPath id="part"><rect width="${percent * 1.8}" height="29"/></clipPath></defs><g class="off">${PEOPLE}</g><g clip-path="url(#part)">${PEOPLE}</g></svg>${oneIn(percent)}</span></div>
<div class="track" aria-hidden="true"><i style="width:${percent}%"></i>${c.id === "JP" ? "" : mark("is-left", japan, "日本")}${mark("", share, "世界 約")}</div>
<p class="src">${source}。${note ? `${esc(note)}。` : ""}数え方は国ごとに違うので、比べるときは目安です。</p></section>`;
}

// 言語の一覧の下に書く、出どころ (英語の出どころは、上の englishPart に出る)
function listNote({ english, others, spoken }, surveys) {
  const s = surveys[others];
  const known = spoken.filter(([, percent]) => percent !== null).map(([id]) => id);
  const notes = [];
  if (s && others === english.survey) notes.push("ほかの言語も、英語と同じ調査の値です。");
  else if (s) notes.push(`${esc(s.who)}の割合です。<a href="${esc(s.url)}">${esc(s.name)}</a>（${esc(s.year)} 年）。`);
  else if (known.some((id) => id !== "en")) notes.push("「約」の付いた割合は、おもに Unicode CLDR の推計です。母語の人だけの値、あとから習った人も入れた値、読み書きのできる人の値が混ざり、古い値もあります。");
  if (known.length > 1) notes.push("1 人がいくつも話すので、足すと 100% を超えることがあります。");
  return notes.length ? `<p class="note">${notes.join("")}</p>` : "";
}

export function countryPanel(c, data) {
  const { languages, surveys } = data;
  const rows = c.spoken.map(([id, percent, official]) => {
    const { survey, write } = id === "en" ? c.english : { survey: c.others };
    const tags = [official && "公用語", write && "読み書き"].filter(Boolean).map((t) => `<span class="tag">${t}</span>`).join("");
    const bar = percent === null ? "" : `<i style="width:${Math.max(1.5, percent)}%"></i>`;
    return `<li class="row" style="--c:var(--${colorOf(id)})"><span class="nm"><span>${breakable(languages[id])}</span>${tags}</span><span class="bar" aria-hidden="true">${bar}</span><span class="v${bar ? "" : " no-data"}">${shareOf(percent, { survey })}</span></li>`;
  });
  // あとから習った人も数えると、おもな言語より多くの人が話す言語があれば、並べて書く (ベルギーのフランス語など)
  const main = c.spoken.find(([id]) => id === c.main)?.[1] ?? 100;
  const wider = c.spoken.find(([id, percent]) => id !== "en" && percent > main);
  const mains = [c.main, wider?.[0]].filter(Boolean).map((id) => esc(languages[id])).join("と");
  return `<div class="head"><h2 tabindex="-1" id="name">${breakable(c.name)}</h2><button class="x" id="close" aria-label="世界全体に戻る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
${mains ? `<p class="lead">おもな言語は、${mains}</p>` : ""}
${englishPart(c, data)}
<section class="lang"><h3>話されている言語</h3>
${rows.length ? `<ul>${rows.join("")}</ul>` : "<p>資料がありません。</p>"}
${listNote(c, surveys)}</section>`;
}
