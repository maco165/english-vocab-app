// 世界のことば地図の、国・言語・国の形を作り直す。
// 書き直すもの: data/countries.csv、data/languages.csv、data/country_languages.csv、public/maps/world.json
// 使い方: node scripts/assign-countries.mjs [取ったファイルを置くフォルダ]  (CLDR の新しい版が出たときに走らせる)
// 英語の割合の調査の値 (data/country_english.csv) と、世界の言語の人数 (data/world_languages.csv) は、手で書く表なので触らない。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatCsv } from "./csv.mjs";

const ROOT = join(import.meta.dirname, "..");
const CACHE = process.argv[2] ?? join(tmpdir(), "vocab-countries");
const GITHUB = "https://raw.githubusercontent.com/";
const CLDR_JSON = `${GITHUB}unicode-org/cldr-json/49.1.0/cldr-json/`;
const CLDR = `${GITHUB}unicode-org/cldr/release-49-1/tools/cldr-code/src/main/resources/org/unicode/cldr/util/data/`;
const NATURAL_EARTH = `${GITHUB}nvkelso/natural-earth-vector/v5.1.2/geojson/`; // jpn は、日本の立場で国境を引いた版
const MAPSHAPER = "mapshaper@0.8.38";

async function get(url) {
  const file = join(CACHE, url.split("/").at(-1));
  if (!existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}
const json = async (url) => JSON.parse(readFileSync(await get(url), "utf8"));

/* ---------- 名前 ---------- */
const { territoryInfo } = (await json(`${CLDR_JSON}cldr-core/supplemental/territoryInfo.json`)).supplemental;
const { languages } = (await json(`${CLDR_JSON}cldr-localenames-full/main/ja/languages.json`)).main.ja.localeDisplayNames;
const { territories } = (await json(`${CLDR_JSON}cldr-localenames-full/main/ja/territories.json`)).main.ja.localeDisplayNames;

const COUNTRY = { US: "アメリカ", CD: "コンゴ民主共和国", CG: "コンゴ共和国", HK: "香港", MO: "マカオ", MM: "ミャンマー" };
// 方言や、呼び名の違うだけのものを、1 つの言語にまとめる
const ARABIC = ["arq", "ary", "apc", "mey", "arz", "shu", "aeb", "ayl", "acm", "ayp", "ars", "acw", "afb", "acx", "apd", "aec", "ajp", "arb", "abv", "acq", "ssh"];
const SAME = {
  ...Object.fromEntries(ARABIC.map((k) => [k, "ar"])),
  fuv: "ff", fuq: "ff", ffm: "ff", fuf: "ff", fub: "ff", wni: "zdj", swb: "zdj", wlc: "zdj", mww: "hmn", hnj: "hmn", nb: "no", nn: "no", lah: "pa",
};
const LANGUAGE = {
  zh: "中国語", fil: "フィリピノ語", mo: "ルーマニア語", no: "ノルウェー語", "ko-KP": "朝鮮語",
  // CLDR に日本語の名前が無いもの
  ryu: "沖縄のことば", skr: "サライキ語", tts: "イサーン語", rkt: "ランプル語", syl: "シレット語", nod: "北タイ語", sou: "南タイ語", lir: "リベリア英語",
  mfa: "パタニ・マレー語", ndc: "ンダウ語", bci: "バウレ語", haz: "ハザラ語", toi: "トンガ語（アフリカ）", ngl: "ロムウェ語", abr: "ブロン語", cak: "カクチケル語",
  kek: "ケクチ語", mxc: "マニカ語", mwk: "マリンケ語", kck: "カランガ語", mam: "マム語", bsq: "バサ語", kjg: "クム語", dnj: "ダン語", mev: "マノ語", zdj: "コモロ語",
  puu: "プヌ語", bzj: "ベリーズ・クレオール語", pov: "ギニアビサウ・クレオール語", zgh: "タマジクト語", bvb: "ブビ語", tsj: "シャルチョプ語", wls: "ウォリス語", fud: "フツナ語",
};
const languageId = (tag, country) => {
  const base = tag.split("_")[0];
  return country === "KP" && base === "ko" ? "ko-KP" : SAME[base] ?? base;
};
const languageName = (id) => LANGUAGE[id] ?? languages[id];

/* ---------- 英語の推計を、使わない理由 ---------- */
// 元の表。JSON には無い、値の書き方 (割合か人数か) と注を読む
const source = new Map(readFileSync(await get(`${CLDR}country_language_population.tsv`), "utf8").split("\n").map((l) => l.split("\t")).filter((r) => r[7] === "en").map((r) => [r[1], r[8]]));
const EMPTY = ["IO", "UM", "GS"]; // 軍や観測の人だけがいる
const ENGLISH_BASED = ["jam", "bzj", "pcm", "kri", "pis", "bi", "tpi", "vic", "lir"]; // 英語をもとにした言葉
// 元の表の注が、値と食い違うか、根拠が無いと書いているもの
const DOUBT = {
  BW: "literacy", ER: "literacy", // 注に「識字率から計算した」とある
  CM: "doubt", // 注は人口の 5 分の 1、値は 38%
  GH: "doubt", // 注は 2000 年の国勢調査で 36.1%、値は 21%
  LS: "doubt", // 注は「5% と見積もられるが、数字は無い」、値は 27%
  MG: "doubt", // 注は「5% は推測」、値は 18%
  PG: "doubt", // 注は「広くは話されていない」、値は 50%
  SB: "doubt", // 注は「話すのは人口の 1〜2%」、値は 100%
  SD: "doubt", // 注は「どのくらい使われているか分からない」、値は 61%
  UG: "doubt", // 注は「ほかに良い数字が見つからない」、値は 3.9%
  ZA: "doubt", // 注は「15 歳より上で読み書きのできる人の 90%」、値は 31%
};
const unused = (id, percent, others) => {
  if (EMPTY.includes(id)) return "empty";
  if (DOUBT[id]) return DOUBT[id];
  if (!source.get(id).trim().endsWith("%")) return "count";
  const mixed = others.some(([k, p]) => p >= 10 && !ENGLISH_BASED.includes(k));
  return mixed && percent >= Number(territoryInfo[id]._literacyPercent) - 2 ? "literacy" : "";
};

/* ---------- 英語のほかの推計の、直し ---------- */
// ほかの資料と大きく食い違う値。数は置きかえ、null は出さない
const FIX = {
  AW: { nl: null }, // 97% は、読み書きのできる人の割合と同じ値
  EG: { cop: null }, // コプト語は礼拝の言葉で、日々話す人はほとんどいない
  FJ: { hi: null }, // インド系の人の割合で、フィジー・ヒンディー語と重なる
  GW: { pov: 90.4, pt: 27.1, fr: 5.1 }, // 2009 年の国勢調査 (表 6)
  JM: { jam: 88.9 }, // 英語の割合と同じ、2005 年の調査 (表 3) の値
  KM: { zdj: 71 }, // 島ごとの言葉 (37% と 34%) の合計
  KZ: { kk: 74, ru: 72, de: null }, // 2021 年の国勢調査 (8 章の表) で「自由に話す」人。ドイツ語は 0.6%
  LA: { hmn: 5.3 }, // 2 つの言葉 (3% と 2.3%) の合計
  PH: { es: null }, // 31% とあるが、いまのフィリピンでスペイン語を話す人はごく少ない
  SY: { fr: null }, // 注に「輸入の相手の国から見積もった」とある
  TL: { pt: null }, // 59% は、読み書きのできる人の割合。注は「2% くらい」
  UA: { pl: null, rue: null, yi: null }, // 2001 年の国勢調査と桁が違う
  UG: { sw: null }, // 75% は、ガンダ語の地域の外の人が全員話すと見なした値 (注にそう書いてある)
};

/* ---------- 国の形 ---------- */
// 線を減らすと、沖縄や国後のような小さい島から消える。残す島を先に選んで 1 つずつの形に分け、
// どれも消えないようにし (keep-shapes)、小さい島ほど点を多めに残す (percentage)
const ISLAND = 400; // km²。これより小さい島は省く。国でいちばん大きい島は、小さくても残す
const areaOf = ([ring]) => {
  const lat = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const flat = ring.reduce((sum, [x, y], i) => sum + x * (ring[i + 1] ?? ring[0])[1] - (ring[i + 1] ?? ring[0])[0] * y, 0) / 2;
  return Math.abs(flat) * 111.2 ** 2 * Math.cos((lat * Math.PI) / 180);
};
const world = await json(`${NATURAL_EARTH}ne_10m_admin_0_countries_jpn.geojson`);
const labels = new Map(); // 国の記号 → 名札の出やすさと、置く所
const pieces = [];
world.features.forEach(({ properties: p, geometry }, i) => {
  if (p.ADMIN === "Antarctica") return;
  const id = p.ISO_A2_EH === "-99" ? `x${i}` : p.ISO_A2_EH; // 国の記号が無い所は x で始める
  if (!labels.has(id)) labels.set(id, p);
  const polygons = (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates).map((c) => [areaOf(c), c]).sort((a, b) => b[0] - a[0]);
  for (const [area, coordinates] of polygons.filter(([area], n) => n === 0 || area >= ISLAND)) {
    pieces.push({ type: "Feature", properties: { id, area }, geometry: { type: "Polygon", coordinates } });
  }
});
const pieceFile = join(CACHE, "pieces.json");
writeFileSync(pieceFile, JSON.stringify({ type: "FeatureCollection", features: pieces }));
const topoFile = join(CACHE, "world.topo.json");
execFileSync("npx", [
  "--yes", MAPSHAPER, pieceFile, "name=c",
  "-simplify", "variable", "weighted", "keep-shapes", "percentage=area < 20000 ? 0.1 : 0.026",
  "-dissolve", "id", "-clean",
  "-o", topoFile, "format=topojson", "quantization=2e4", "force",
], { stdio: ["ignore", "ignore", "inherit"] });
const topo = JSON.parse(readFileSync(topoFile, "utf8"));
const shapes = topo.objects.c.geometries.filter((g) => g.type);
writeFileSync(join(ROOT, "public/maps/world.json"), JSON.stringify({
  t: topo.transform,
  a: topo.arcs,
  g: shapes.map((g) => [g.properties.id, g.type === "Polygon" ? [g.arcs] : g.arcs]),
}));

/* ---------- 国と、話されている言語 ---------- */
// 名札を置く所 (東経、北緯)。もとの値では、海にはみ出すか、ほかの国と重なるもの
const LABEL = {
  RU: [97, 62], US: [-98.5, 39.3], CA: [-104, 58], JP: [137.6, 36.3], NO: [9.5, 61.3], ID: [113.8, -0.4], FR: [2.5, 46.7], CL: [-71, -32], GL: [-41, 73],
  VN: [107.6, 15.2], MY: [102.2, 4.1], NZ: [172.2, -42.8], KI: [173, 1.4], FJ: [178, -17.8], PF: [-149.4, -17.6],
};
// いちばん話される言語を、割合の順だけで決めない国
const MAIN = {
  BZ: "en", GB: "en", GI: "en", IE: "en", // 英語の推計は使わないが、英語がいちばん話される
  FJ: "fj", FM: "chk", GM: "man", MW: "ny", PH: "fil", SZ: "ss", ZA: "zu", // 英語の値だけが、あとから習った人も数えている
};
const LIMIT = 6; // 1 つの国に出す言語の数

const countries = [];
const spoken = [];
const nameless = [];
for (const { properties: { id } } of shapes) {
  const p = { ...labels.get(id), id };
  const info = territoryInfo[id];
  if (!info) continue;
  const share = new Map(); // 言語 → [割合, 公用語か]
  for (const [tag, x] of Object.entries(info.languagePopulation ?? {})) {
    const id = languageId(tag, p.id);
    if (id === "und") continue;
    const [percent, official] = share.get(id) ?? [0, 0];
    const status = x._officialStatus ?? "";
    share.set(id, [Math.max(percent, Number(x._populationPercent)), official || (status && !status.includes("regional") ? 1 : 0)]);
  }
  for (const [id, percent] of Object.entries(FIX[p.id] ?? {})) {
    if (percent === null && !share.delete(id)) throw new Error(`FIX: ${p.id} の ${id} は、もうありません`);
    if (percent !== null) share.set(id, [percent, share.get(id)?.[1] ?? 0]);
  }
  const all = [...share].map(([id, [percent, official]]) => [id, percent, official]).sort((a, b) => b[1] - a[1]);
  const english = all.find(([id]) => id === "en");
  const others = all.filter(([id]) => id !== "en");
  const why = english && unused(p.id, english[1], others);
  const kept = others.filter(([id, percent], i) => (percent >= 1 || i === 0) && (languageName(id) || (nameless.push(`${p.id} ${id} ${percent}`), false))).slice(0, LIMIT);
  // 公用語でない英語は、割合が高くても、その国の「いちばん話される言語」にしない
  const first = english && english[2] && !why && !(kept[0]?.[1] > english[1]) ? "en" : kept[0]?.[0] ?? (english ? "en" : "");
  const [lon, lat] = LABEL[p.id] ?? [p.LABEL_X, p.LABEL_Y];
  countries.push([p.id, COUNTRY[p.id] ?? territories[p.id], info._population, MAIN[p.id] ?? first, lon.toFixed(2), lat.toFixed(2), p.LABELRANK]);
  for (const [id, percent, official] of [...(english ? [english] : []), ...kept]) {
    spoken.push([p.id, id, Math.max(0.1, percent).toFixed(1).replace(/\.0$/, ""), official, id === "en" ? why : ""]);
  }
}
countries.sort((a, b) => (a[0] < b[0] ? -1 : 1));
spoken.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : b[2] - a[2]));

const DATA = join(ROOT, "data");
const ids = [...new Set([...spoken.map((s) => s[1]), "bn", "id", "ur"])].sort(); // 後ろの 3 つは、世界の言語の表に出る
writeFileSync(join(DATA, "countries.csv"), formatCsv(["id", "name", "population", "main", "lon", "lat", "rank"], countries));
writeFileSync(join(DATA, "languages.csv"), formatCsv(["id", "name"], ids.map((id) => [id, languageName(id)])));
writeFileSync(join(DATA, "country_languages.csv"), formatCsv(["country_id", "language_id", "percent", "official", "unused"], spoken));

const estimates = spoken.filter((s) => s[1] === "en");
const count = Object.groupBy(estimates, (s) => s[4] || "使う");
console.log(`国と地域 ${countries.length}、言語 ${ids.length}、国ごとの言語 ${spoken.length} 行`);
console.log("英語の推計:", Object.entries(count).map(([k, l]) => `${k} ${l.length} (${l.map((s) => s[0]).join(" ")})`).join(" / "));
console.log("名前が無くて省いた言語 (5% 以上):", nameless.filter((s) => s.split(" ")[2] >= 5).join("、") || "無し");
