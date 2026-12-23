// 公開の語彙リストを取り、data/words.csv の語がどれに載っているかを data/lists.csv に書き直す。
// 使い方: node scripts/assign-lists.mjs [リストを置くフォルダ]  (語を足したときに走らせる)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatCsv, parseCsv } from "./csv.mjs";

const DATA = join(import.meta.dirname, "../data");
const CACHE = process.argv[2] ?? join(tmpdir(), "vocab-lists");
const NGSL = "https://www.newgeneralservicelist.com/s/";
const CEFRJ = "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/";
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

async function table(url) {
  const file = join(CACHE, url.split("/").at(-1));
  if (!existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  // 配布ファイルの先頭にある ## の説明は、引用符を含むので読み飛ばす
  const text = readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/^"?##.*\r?\n/gm, "");
  return parseCsv(text).map((r) => r.cells.map((c) => c.trim()));
}

const read = (name) => parseCsv(readFileSync(join(DATA, name), "utf8")).slice(1).map((r) => r.cells);
const words = read("words.csv");
const posOf = Map.groupBy(read("senses.csv"), ([id]) => id);

// 見出し語とその変化形 → 見出し語の順位
async function ranks(list) {
  const rank = new Map((await table(`${NGSL}${list}_12_stats.csv`)).slice(1).map((r) => [r[0].toLowerCase(), r[1]]));
  const forms = new Map();
  for (const row of await table(`${NGSL}${list}_12_lemmatized_for_research.csv`)) {
    const head = row[0].toLowerCase();
    for (const form of row) if (form && rank.has(head)) forms.set(form.toLowerCase(), rank.get(head));
  }
  return forms;
}

// 語 → [品詞, CEFR]。1 つの語に品詞ごとのレベルがある
async function levels(file) {
  const map = new Map();
  for (const [head, pos, level] of (await table(CEFRJ + file)).slice(1)) {
    for (const h of head.toLowerCase().split("/")) {
      if (!map.has(h)) map.set(h, []);
      map.get(h).push([pos, level]);
    }
  }
  return map;
}

const cefr = [
  ["CEFR-J", await levels("cefrj-vocabulary-profile-1.5.csv")],
  ["Octanove", await levels("octanove-vocabulary-profile-c1c2-1.0.csv")],
];
const service = [];
for (const list of ["NGSL", "TSL", "NAWL"]) service.push([list, await ranks(list)]);

const rows = [];
// リストの見出しと、収録語のつづりが違うもの
const SPELLING = { advisor: "adviser" };
for (const [id, word] of words) {
  const key = word.toLowerCase();
  const pos = (posOf.get(id) ?? []).map((s) => s[2]);
  // 最初に出す意味の品詞 → ほかの意味の品詞 → どの品詞でも、の順に探し、易しいほうを取る
  const pick = (entries) => {
    const found = [[pos[0]], pos, entries.map((e) => e[0])]
      .map((want) => entries.filter((e) => want.includes(e[0])))
      .find((hit) => hit.length > 0);
    return found.map((e) => e[1]).sort((a, b) => CEFR.indexOf(a) - CEFR.indexOf(b))[0];
  };
  const hit = cefr.find(([, map]) => map.has(key));
  if (hit) rows.push([id, word, hit[0], pick(hit[1].get(key))]);
  for (const [list, map] of service) {
    const rank = map.get(key) ?? map.get(SPELLING[key]);
    if (rank) rows.push([id, word, list, rank]);
  }
}
writeFileSync(join(DATA, "lists.csv"), formatCsv(["word_id", "word", "list", "value"], rows));
console.log(`lists.csv: ${rows.length} 件`);
