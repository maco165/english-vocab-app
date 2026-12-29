import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { decode, ringOf, toX, toY } from "../src/world/shapes.js";
import { countryPanel, englishOf, esc, match, oneIn } from "../src/world/text.js";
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
const holds = (id, lon, lat) => {
  const [x, y] = [toX(lon), toY(lat)];
  const rings = map.g.find(([shape]) => shape === id)[1].flat().map((numbers) => ringOf(numbers, lines));
  const crossings = rings.flatMap((ring) => ring.filter(([ax, ay], i) => {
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
    // 言語の一覧にも、同じ英語の値が 1 回だけ出る
    assert.deepEqual(c.spoken.filter(([id]) => id === "en").map(([, p]) => p), percent === null ? [] : [percent], c.name);
    if (percent !== null) assert.ok(panel.includes(`<span class="v">${shown.replace("読み書き ", "")}</span>`), c.name);
    assert.equal(panel.includes('<span class="tag">読み書き</span>'), Boolean(write), c.name);
  }
  for (const has of [(e) => e.survey, (e) => e.write, (e) => e.percent === null]) assert.ok(data.countries.some((c) => has(c.english)));
});

test("使わないと決めた推計は、調査の値が無ければ「資料なし」にして、理由を添える", () => {
  const nothing = data.countries.filter((c) => c.english.why);
  assert.ok(nothing.length > 0);
  for (const c of nothing) assert.match(countryPanel(c, data), /<strong>資料なし<\/strong><p class="src">(推計はありますが|定住する人がいない)/, c.name);
});

test("「いちばん話されている言語」と書くのは、一覧の先頭と同じ国だけにする", () => {
  const says = (c) => /いちばん話されている言語は、([^<]*)</.exec(countryPanel(c, data))?.[1];
  for (const c of data.countries) assert.ok(says(c) === undefined || says(c) === data.languages[c.spoken[0][0]], c.name);
  assert.equal(says(country("JP")), "日本語");
  assert.match(countryPanel(country("PH"), data), /おもな言語は、フィリピノ語/);
});

test("見出しの文が、数字と合っている", () => {
  assert.match(page.html, /<h1><span>世界の約 5 人に 1 人が、<\/span><span>英語を話す<\/span><\/h1>/);
  assert.match(page.html, /そのうち 4 人に 3 人は、/);
  assert.ok(data.share > 17 && data.share < 20, `${data.share}`);
  assert.equal(country("JP").english.percent, data.japan);
  assert.deepEqual([13.4, 20, 34.9, 64, 95].map(oneIn), ["約 7 人に 1 人", "約 5 人に 1 人", "10 人に約 3 人", "10 人に約 6 人", "ほとんど全員"]);
});

test("国を探すときは、ひらがな・「・」の有無・言語の名前でも見つかる", () => {
  assert.equal(match("しんがぽーる", "シンガポール", "英語"), 3);
  assert.equal(match("ボスニアヘルツェゴビナ", "ボスニア・ヘルツェゴビナ", "ボスニア語"), 3);
  assert.equal(match("ギニア", "赤道ギニア", "スペイン語"), 2);
  assert.equal(match("スペイン", "メキシコ", "スペイン語"), 1);
  assert.equal(match("ドイツ", "メキシコ", "スペイン語"), 0);
  assert.equal(match("", "日本", "日本語"), 1);
});

test("地図を動かすのに要る部品とファイルが、ページにそろっている", () => {
  const script = page.files["map.js"];
  const panels = countryPanel(country("JP"), data);
  for (const [, id] of script.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(`${page.html}${panels}`.includes(`id="${id}"`), `id ${id}`);
  for (const [, file] of script.matchAll(/from "\.\/([^"]+)"/g)) assert.ok(page.files[file], file);
  for (const id of [...data.countries.flatMap((c) => [c.main, ...c.spoken.map(([l]) => l)]), ...world.speakers.map((s) => s.language_id)]) assert.ok(id === "" || data.languages[id], id);
  for (const [name, text] of [["index.html", page.html], ...Object.entries(page.files)]) assert.ok(!text.includes("見本"), name);
});
