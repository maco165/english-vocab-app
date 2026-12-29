import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { decode, ringOf, toX, toY } from "../src/world/shapes.js";
import { countryPanel, englishOf, esc, keysOf, match, oneIn, reading, searchKey, speaks, stepOf, tagOf } from "../src/world/text.js";
import { buildData } from "./build-data.mjs";
import { worldPage } from "./world-page.mjs";

const { world } = buildData();
const page = worldPage(world);
const data = JSON.parse(page.files["data.json"]);
const map = JSON.parse(readFileSync(join(import.meta.dirname, "../public/maps/world.json"), "utf8"));
const country = (id) => data.countries.find((c) => c.id === id);
const rowOf = (id) => page.html.match(new RegExp(`<button data-id="${id}">(.*?)</button>`))[1];

// 国の形の中に、その点があるか。右へ線を引いて、形の線と何回交わるかを数える
const lines = decode(map);
const rings = new Map(map.g.map(([id, polygons]) => [id, polygons.flat().map((numbers) => ringOf(numbers, lines))]));
const holds = (id, lon, lat) => {
  const [x, y] = [toX(lon), toY(lat)];
  const crossings = rings.get(id).flatMap((ring) => ring.filter(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax);
  }));
  return crossings.length % 2 === 1;
};

test("どの国にも形があり、日本の形には、沖縄本島や国後島・択捉島も入る", () => {
  const shapes = new Set(map.g.map(([id]) => id));
  assert.deepEqual(data.countries.filter((c) => !shapes.has(c.id)).map((c) => c.id), []);
  assert.deepEqual([...shapes].filter((id) => !country(id) && !id.startsWith("x")), []); // x で始まるのは、国の記号が無い所
  for (const [name, lon, lat] of [["東京", 139.7, 35.7], ["沖縄本島", 128.0, 26.52], ["佐渡島", 138.4, 38.05], ["国後島", 145.85, 44.1], ["択捉島", 147.9, 45.0]]) assert.ok(holds("JP", lon, lat), name);
  assert.ok(!holds("RU", 147.9, 45.0));
});

test("名札を置く点は、ほかの国の中に無い", () => {
  for (const c of data.countries) assert.deepEqual([...rings.keys()].filter((id) => id !== c.id && holds(id, c.lon, c.lat)), [], c.name);
});

test("英語の割合は、調査の値だけをそのまま出し、推計には「約」を、読み書きの値には「読み書き」を必ず付ける", () => {
  for (const c of data.countries) {
    const { percent, survey, write } = c.english;
    const panel = countryPanel(c, data);
    const shown = percent === null ? "資料なし" : englishOf(c);
    assert.ok(rowOf(c.id).includes(`>${shown}</span>`), c.name);
    assert.equal(shown.startsWith("約 "), percent !== null && !survey, c.name);
    assert.equal(shown.startsWith("読み書き "), survey !== undefined && data.surveys[survey].skill === "write", c.name);
    assert.ok(panel.includes(`<h3>${write ? "英語の読み書きができる人" : "英語を話す人"}<`), c.name);
    assert.equal(panel.includes("話せるかは調べていません"), Boolean(write), c.name);
    assert.equal(/class="kind[^>]*>([^<]*)</.exec(panel)?.[1], percent === null ? undefined : survey ? "調査" : "推計", c.name);
    assert.equal(panel.includes("<small>約</small>"), percent !== null && !survey, c.name);
    if (survey) assert.ok(panel.includes(`href="${esc(data.surveys[survey].url)}"`), c.name);
    // 言語の一覧にも、同じ英語の値が 1 回だけ出る。割合が無ければ、公用語か、おもな言語のときだけ「資料なし」と出る
    const official = c.spoken.some(([id, , mark]) => id === "en" && mark);
    assert.deepEqual(c.spoken.filter(([id]) => id === "en").map(([, p]) => p), percent !== null || official || c.main === "en" ? [percent] : [], c.name);
    if (percent !== null) assert.ok(panel.includes(`<span class="v">${shown.replace("読み書き ", "")}</span>`), c.name);
    assert.equal(panel.includes('<span class="tag">読み書き</span>'), Boolean(write), c.name);
  }
  // 地図の名札は、「読み書き」だけを省く
  for (const c of data.countries) assert.equal(tagOf(c, "en"), englishOf(c).replace("読み書き ", "").replace("約 ", "約"), c.name);
  for (const has of [(e) => e.survey, (e) => e.write, (e) => e.percent === null]) assert.ok(data.countries.some((c) => has(c.english)));
});

test("使わないと決めた推計は、調査の値が無ければ「資料なし」にして、理由を添える", () => {
  const nothing = data.countries.filter((c) => c.english.why);
  assert.ok(nothing.length > 0);
  for (const c of nothing) assert.match(countryPanel(c, data), /<strong>資料なし<\/strong><p class="src">(推計はありますが|定住する人がいない)/, c.name);
});

test("どの言語の割合も、推計には「約」を付けて調査の値と分け、分からないものは「資料なし」にする", () => {
  const seen = { 調査: 0, 推計: 0, 資料なし: 0 };
  for (const c of data.countries) {
    const panel = countryPanel(c, data).replaceAll("<wbr>", "");
    const shown = [...panel.matchAll(/<span class="nm"><span>([^<]*).*?<span class="bar" aria-hidden="true">(.*?)<\/span><span class="v[^"]*">([^<]*)<\/span><\/li>/g)];
    assert.deepEqual(shown.map((m) => m[1]), c.spoken.map(([id]) => esc(data.languages[id])), c.name);
    c.spoken.forEach(([id, percent], i) => {
      const kind = percent === null ? "資料なし" : (id === "en" ? c.english.survey : c.others) ? "調査" : "推計";
      seen[kind]++;
      assert.match(shown[i][3], { 調査: /^[\d.]+%$/, 推計: /^約 [\d.]+%$/, 資料なし: /^資料なし$/ }[kind], `${c.name} ${id}`);
      assert.equal(shown[i][2] === "", percent === null, `${c.name} ${id}`); // 棒が無いのは、割合の分からない言語だけ
    });
    // 出どころ。推計が 1 つも出ない国に、推計の説明を書かない
    const estimated = !c.others && c.spoken.some(([id, percent]) => id !== "en" && percent !== null);
    assert.equal(panel.includes("おもに Unicode CLDR の推計です"), estimated, c.name);
    if (c.others) assert.ok(panel.includes(`href="${esc(data.surveys[c.others].url)}"`), c.name);
  }
  assert.ok(Object.values(seen).every((n) => n > 10), JSON.stringify(seen));
  assert.match(countryPanel(country("HK"), data), /ほかの言語も、英語と同じ調査の値です。/);
  assert.match(countryPanel(country("BA"), data), /母語に挙げた人の割合です。/);
});

test("おもな言語は 1 つ書き、それより多くの人が話す言語があれば、並べて書く", () => {
  const says = (c) => /おもな言語は、([^<]*)</.exec(countryPanel(c, data))?.[1];
  for (const c of data.countries) assert.ok(c.main === "" ? says(c) === undefined : says(c).startsWith(esc(data.languages[c.main])), c.name);
  assert.deepEqual(["JP", "BE", "HK", "PH", "KP"].map((id) => says(country(id))), ["日本語", "オランダ語とフランス語", "広東語", "フィリピノ語", "朝鮮語"]);
});

test("言語を強調したとき、10% 以上の人が話す国に色を付け、名札にその割合を出す", () => {
  assert.deepEqual([["HK", "zh"], ["CA", "fr"], ["US", "es"], ["JP", "fr"], ["ID", "id"]].map(([id, language]) => speaks(country(id), language)), [true, true, false, false, false]); // インドネシア語は割合が分からない
  assert.deepEqual([["HK", "zh"], ["PH", "fil"], ["US", "en"]].map(([id, language]) => tagOf(country(id), language)), ["54%", "約60%", "96%"]);
  for (const { language_id: language } of world.speakers) for (const c of data.countries.filter((x) => speaks(x, language))) assert.match(tagOf(c, language), /^約?[\d.]+%$/, `${c.name} ${language}`);
});

test("見出しの文が、数字と合っている", () => {
  assert.match(page.html, /<h1><span>世界の約 5 人に 1 人が、<\/span><span>英語を話す<\/span><\/h1>/);
  assert.match(page.html, /そのうち約 4 人に 3 人は、/);
  assert.ok(data.share > 17 && data.share < 20, `${data.share}`);
  assert.equal(country("JP").english.percent, data.japan);
  assert.deepEqual([13.4, 20, 34.9, 64, 95].map(oneIn), ["約 7 人に 1 人", "約 5 人に 1 人", "10 人に約 3 人", "10 人に約 6 人", "ほとんど全員"]);
});

test("図の長さと、日本・世界の目印は、数字のとおりの所にある", () => {
  const panel = countryPanel(country("JM"), data);
  assert.match(panel, /<rect width="160\.74\d*" height="29"\/>/); // 89.3% × 1.8
  assert.match(panel, /<div class="track" aria-hidden="true"><i style="width:89\.3%"><\/i>/);
  assert.match(panel, /style="left:13\.4%"><span>日本 13%</);
  assert.match(panel, new RegExp(`style="left:${data.share}%"><span>世界 約 19%<`));
  assert.ok(!countryPanel(country("JP"), data).includes("<span>日本 "));
  assert.deepEqual([0, 19.9, 20, 59.9, 80, 100].map(stepOf), [0, 0, 1, 2, 4, 4]);
});

test("世界の言語の割合は、人数を世界の人口で割った値", () => {
  const row = (id) => page.html.match(new RegExp(`data-language="${id}".*?<span class="v">([^<]*)<`))[1];
  assert.deepEqual(["en", "zh", "hi", "ja"].map(row), ["19%", "15%", "7.6%", "1.6%"]);
});

test("名前に HTML の記号が入っても、そのまま文字として出る", () => {
  const bad = "<img src=x>";
  const languages = Object.fromEntries(Object.keys(world.languages).map((id) => [id, bad]));
  const surveys = Object.fromEntries(Object.entries(world.surveys).map(([id, s]) => [id, { ...s, name: bad, who: bad, year: bad }]));
  const countries = world.countries.map((c) => ({ ...c, name: bad, english: { ...c.english, note: bad } }));
  assert.ok(!worldPage({ ...world, languages, surveys, countries }).html.includes(bad));
  for (const c of countries) assert.ok(!countryPanel(c, { ...data, languages, surveys }).includes(bad));
});

test("国を探すときは、読み・「・」の有無・言語の名前・ほかの呼び名でも見つかる", () => {
  const score = (query, id) => match(query, keysOf(country(id).name, data.languages[country(id).main]));
  for (const [query, id] of [["しんがぽーる", "SG"], ["ボスニアヘルツェゴビナ", "BA"], ["にほん", "JP"], ["かんこく", "KR"], ["ちゅうごく", "CN"], ["みなみあふりか", "ZA"], ["英国", "GB"], ["米国", "US"]]) assert.equal(score(query, id), 3, query);
  assert.equal(score("ギニア", "GQ"), 2);
  for (const query of ["スペイン", "すぺいんご"]) assert.equal(score(query, "MX"), 1);
  assert.equal(score("えいご", "AU"), 1);
  assert.equal(score("ドイツ", "MX"), 0);
  assert.equal(score("", "JP"), 1);
  for (const name of data.countries.flatMap((c) => [c.name, data.languages[c.main] ?? ""])) assert.doesNotMatch(reading(searchKey(name)), /\p{Script=Han}/u);
});

test("地図を動かすのに要る部品とファイルが、ページにそろっている", () => {
  const script = page.files["map.js"];
  const panels = countryPanel(country("JP"), data);
  for (const [, id] of script.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(`${page.html}${panels}`.includes(`id="${id}"`), `id ${id}`);
  for (const [, file] of script.matchAll(/from "\.\/([^"]+)"/g)) assert.ok(page.files[file], file);
  assert.ok(script.includes('addEventListener("pageshow", ask)')); // 「戻る」のあとに描き直す
  // Vite を通さずに配るので、対象のブラウザ (Safari 16・Chrome 107・Firefox 104) に無い命令は使わない
  for (const file of ["map.js", "shapes.js", "text.js"]) assert.doesNotMatch(page.files[file], /\b(groupBy|toSorted|toReversed|toSpliced|roundRect|withResolvers)\b|\(\?<[=!]/, file);
  for (const id of [...data.countries.flatMap((c) => [c.main, ...c.spoken.map(([l]) => l)]), ...world.speakers.map((s) => s.language_id)]) assert.ok(id === "" || data.languages[id], id);
  for (const [name, text] of [["index.html", page.html], ...Object.entries(page.files)]) assert.ok(!text.includes("見本"), name);
});
