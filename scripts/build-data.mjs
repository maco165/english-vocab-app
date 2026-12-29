// data/*.csv を SQLite の制約で検査し、アプリが読む JSON を作る。
// 使い方: node scripts/build-data.mjs (npm run dev / build の前に自動で動く)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./csv.mjs";
import { showNote, splitWord } from "./word-split.mjs";

const ROOT = join(import.meta.dirname, "..");
const TABLES = ["words", "senses", "cores", "word_groups", "group_words", "aliases", "links", "lists", "units", "grammar", "grammar_examples", "grammar_needs", "grammar_parts", "etymology", "parts", "word_parts", "word_splits", "pronunciations", "path_words", "tips", "languages", "countries", "country_languages", "language_surveys", "country_english", "country_spoken", "world_languages"]; // 参照される表を先に入れる

function readCsv(path, table) {
  try {
    // fatal: 表計算が Shift_JIS で保存したファイルを、文字化けしたまま通さない
    return parseCsv(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path)));
  } catch (e) {
    const reason = e instanceof TypeError ? "UTF-8 で保存してください" : e.message;
    throw new Error(`${table}.csv: ${reason}`, { cause: e });
  }
}

function loadTable(db, dir, table) {
  const columns = db.prepare(`SELECT name FROM pragma_table_info('${table}')`).all().map((c) => c.name);
  const [header, ...rows] = readCsv(join(dir, `${table}.csv`), table);
  if (header?.cells.join() !== columns.join()) {
    throw new Error(`${table}.csv: 見出しは ${columns.join()} にしてください`);
  }
  const insert = db.prepare(`INSERT INTO ${table} VALUES (${columns.map(() => "?").join()})`);
  for (const { line, cells } of rows) {
    try {
      if (cells.length !== columns.length) {
        throw new Error(`列が ${cells.length} 個あります (正しくは ${columns.length} 個)`);
      }
      // SQLite の trim() は半角空白しか見ないので、全角空白などはここで止める
      if (cells.some((c) => c !== c.trim() || /[\t\r\n]/.test(c))) {
        throw new Error("前後の空白、タブ、改行を消してください");
      }
      insert.run(...cells);
    } catch (e) {
      throw new Error(`${table}.csv ${line} 行目: ${e.message}`, { cause: e });
    }
  }
}

const STAGES = ["elementary", "junior", "high", "none"];

// 文法の地図。先に要る文法をたどって並べ、例文の分解がその範囲に収まっているかを確かめる
export function grammarMap(rows, needs, parts) {
  const byId = new Map(rows.map((g) => [g.id, g]));
  const before = new Map(); // id → 先に要る文法の全部
  const visit = (id, trail) => {
    if (trail.includes(id)) throw new Error(`grammar_needs.csv: 文法 ${[...trail, id].join(" → ")} が輪になっています`);
    if (!before.has(id)) {
      const all = new Set();
      for (const n of needs.get(id) ?? []) {
        if (STAGES.indexOf(byId.get(n.needs_id).stage) > STAGES.indexOf(byId.get(id).stage)) {
          throw new Error(`grammar_needs.csv: 文法 ${id} が、あとの学校段階の ${n.needs_id} を先に求めています`);
        }
        all.add(n.needs_id);
        for (const x of visit(n.needs_id, [...trail, id])) all.add(x);
      }
      before.set(id, all);
    }
    return before.get(id);
  };
  // 同じ学校段階の中での段。先に要るものより必ず下に来る
  const row = (id) =>
    Math.max(0, ...(needs.get(id) ?? []).filter((n) => byId.get(n.needs_id).stage === byId.get(id).stage).map((n) => row(n.needs_id) + 1));
  return new Map(rows.map(({ id, examples }) => {
    const all = visit(id, []);
    const own = parts.get(id) ?? [];
    const example = examples[(own[0]?.example_no ?? 0) - 1];
    const en = example?.en.replace(/\s*\([^)]*\)$/, "");
    if (own.map((p) => p.en).join(" ") !== en) throw new Error(`grammar_parts.csv: 文法 ${id} の部品をつなげても、例文になりません`);
    if (!own.some((p) => p.uses_id === id)) throw new Error(`grammar_parts.csv: 文法 ${id} の例文に、その文法の部品がありません`);
    for (const p of own) {
      if (p.uses_id !== id && !all.has(p.uses_id)) throw new Error(`grammar_parts.csv: 文法 ${id} の「${p.en}」が使う ${p.uses_id} は、先に要る文法に入っていません`);
    }
    return [id, {
      row: row(id),
      needs: (needs.get(id) ?? []).map((n) => ({ id: n.needs_id, why: n.why })),
      parts: own.map((p) => ({ en: p.en, uses: p.uses_id, note: p.note })),
      partsExample: own[0].example_no - 1,
    }];
  }));
}

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", null];
const APART = 10; // 似た意味・反対の意味・つづりの似た語は、この数だけ離して出す

// and や of のような語は、いちばん多く出るが、単語カードで覚えるものではない。物や動きの語を先に出す
const LATER = { preposition: 400, conjunction: 400, adverb: 150 };

// 新しい単語を出す順。段階ごとに、よく使う語から。混ざりやすい組が 1 日の中に並ばないよう、後ろへずらす。
// near は、単語の id → 似た意味・程度の仲間の id
export function studyOrder(words, rank, near = new Map()) {
  const at = (w) => (rank.get(w.id) ?? Infinity) + (LATER[w.senses[0].pos] ?? 0);
  const order = new Map();
  for (const level of LEVELS) {
    let waiting = words
      .filter((w) => w.cefr === level)
      .sort((a, b) => at(a) - at(b) || a.unit - b.unit || a.position - b.position);
    const recent = [];
    while (waiting.length > 0) {
      const clash = (w) => [...(near.get(w.id) ?? []), ...(w.links.synonym ?? []), ...(w.links.antonym ?? []), ...(w.links.confusable ?? [])].some((id) => recent.includes(id));
      const next = waiting.slice(0, 60).find((w) => !clash(w)) ?? waiting[0];
      waiting = waiting.filter((w) => w !== next);
      order.set(next.id, order.size);
      recent.push(next.id);
      if (recent.length >= APART) recent.shift();
    }
  }
  return order;
}

// 制約では書けない、行をまたぐ決まり。1 行でも返れば誤り。
const RULES = [
  [
    "id と単語の食い違い",
    `SELECT c.id, c.word FROM (
       SELECT a_id AS id, a_word AS word FROM links UNION ALL SELECT b_id, b_word FROM links
       UNION ALL SELECT word_id, word FROM lists UNION ALL SELECT word_id, word FROM units
       UNION ALL SELECT word_id, word FROM etymology UNION ALL SELECT word_id, word FROM word_parts
       UNION ALL SELECT word_id, word FROM word_splits
       UNION ALL SELECT word_id, word FROM pronunciations UNION ALL SELECT word_id, word FROM path_words
       UNION ALL SELECT word_id, word FROM tips UNION ALL SELECT word_id, word FROM cores
       UNION ALL SELECT word_id, word FROM group_words
     ) c JOIN words w ON w.id = c.id WHERE w.word <> c.word`,
  ],
  ["1 つの単元にレベルが 2 つある", "SELECT unit FROM units GROUP BY unit HAVING count(DISTINCT level) > 1"],
  [
    "同じ単元に、類義語か綴りの似た語が並んでいる",
    `SELECT a.unit, a.word, b.word AS other FROM links l
     JOIN units a ON a.word_id = l.a_id JOIN units b ON b.word_id = l.b_id AND b.unit = a.unit
     WHERE l.type IN ('synonym', 'confusable')`,
  ],
  [
    "似た意味と反対の意味の両方になっている組",
    "SELECT a_word, b_word FROM links WHERE type IN ('synonym', 'antonym') GROUP BY a_id, b_id HAVING count(*) > 1",
  ],
  ["部品の no が 1 からの連番でない単語", "SELECT word_id, word FROM word_parts GROUP BY word_id HAVING max(no) <> count(*)"],
  ["どの語にも使われていない部品", "SELECT part FROM parts WHERE part NOT IN (SELECT part FROM word_parts)"],
  ["例文の無い文法", "SELECT id, title FROM grammar WHERE id NOT IN (SELECT grammar_id FROM grammar_examples)"],
  ["意味が 1 つも無い単語", "SELECT id, word FROM words WHERE id NOT IN (SELECT word_id FROM senses)"],
  ["意味の no が 1 からの連番でない単語", "SELECT word_id FROM senses GROUP BY word_id HAVING max(no) <> count(*)"],
  [
    "words.csv にも aliases.csv にも無い id (消した単語は aliases.csv に足す)",
    `WITH RECURSIVE n (id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM n WHERE id < (SELECT max(id) FROM words))
     SELECT id FROM n WHERE id NOT IN (SELECT id FROM words UNION SELECT old_id FROM aliases)`,
  ],
  [
    "中心のイメージがあるのに、広がり方の無い意味",
    "SELECT c.word, s.no FROM cores c JOIN senses s ON s.word_id = c.word_id WHERE s.how = ''",
  ],
  [
    "中心のイメージが無いのに、広がり方がある (書けるのは「別の語」だけ)",
    "SELECT word_id, no, how FROM senses WHERE how NOT IN ('', '別の語') AND word_id NOT IN (SELECT word_id FROM cores)",
  ],
  [
    "広がる先の無い中心のイメージ",
    "SELECT word FROM cores c WHERE (SELECT count(*) FROM senses s WHERE s.word_id = c.word_id AND s.how <> '別の語') < 2",
  ],
  ["意味の仲間に入っていない単語", "SELECT id, word FROM words WHERE id NOT IN (SELECT word_id FROM group_words)"],
  ["6 つ以上の仲間に入っている単語", "SELECT word FROM group_words GROUP BY word_id HAVING count(*) > 5"],
  ["仲間の no が 1 からの連番でないか、1 語しかいない", "SELECT group_id FROM group_words GROUP BY group_id HAVING max(no) <> count(*) OR count(*) < 2"],
  [
    "似た意味か程度の仲間なのに、意味合いが書かれていない",
    "SELECT g.title, w.word FROM word_groups g JOIN group_words w ON w.group_id = g.id WHERE g.kind <> 'set' AND w.note = ''",
  ],
  [
    "同じ仲間の中に、同じ意味合いが 2 つある",
    "SELECT group_id, note FROM group_words WHERE note <> '' GROUP BY group_id, note HAVING count(*) > 1",
  ],
  [
    "仲間が指す番号の意味が無い",
    "SELECT group_id, word, sense FROM group_words w WHERE NOT EXISTS (SELECT 1 FROM senses s WHERE s.word_id = w.word_id AND s.no = w.sense)",
  ],
  [
    "似た意味の語なのに、違いを書いた仲間で一緒にいない",
    `SELECT a_word, b_word FROM links l WHERE type = 'synonym' AND NOT EXISTS (
       SELECT 1 FROM group_words a JOIN group_words b ON b.group_id = a.group_id JOIN word_groups g ON g.id = a.group_id
       WHERE a.word_id = l.a_id AND b.word_id = l.b_id AND g.kind <> 'set')`,
  ],
  ["発音記号の無い単語", "SELECT id, word FROM words WHERE id NOT IN (SELECT word_id FROM pronunciations WHERE pos = '')"],
  [
    "品詞ごとの発音記号なのに、その品詞の意味が無いか、最初に出す意味と品詞か読みが同じ",
    `SELECT p.word, p.pos FROM pronunciations p LEFT JOIN pronunciations top ON top.word_id = p.word_id AND top.pos = ''
     WHERE p.pos <> '' AND (top.ipa IS NULL OR top.ipa = p.ipa
       OR p.pos = (SELECT pos FROM senses WHERE word_id = p.word_id AND no = 1)
       OR p.pos NOT IN (SELECT pos FROM senses WHERE word_id = p.word_id))`,
  ],
  ["やめた id が words.csv に残っている", "SELECT old_id FROM aliases WHERE old_id IN (SELECT id FROM words)"],
  ["単元に入っていない単語 (scripts/assign-units.mjs を走らせる)", "SELECT id, word FROM words WHERE id NOT IN (SELECT word_id FROM units)"],
  [
    "調査の表の国名が、countries.csv と違う",
    `SELECT s.country_id, s.country FROM (SELECT country_id, country FROM country_english UNION SELECT country_id, country FROM country_spoken) s
     JOIN countries c ON c.id = s.country_id WHERE c.name <> s.country`,
  ],
  ["どの国にも使っていない調査", "SELECT id FROM language_surveys WHERE id NOT IN (SELECT survey_id FROM country_english UNION SELECT survey_id FROM country_spoken)"],
  ["1 つの国の、英語のほかの言語に、2 つの調査を使っている", "SELECT country_id FROM country_spoken GROUP BY country_id HAVING count(DISTINCT survey_id) > 1"],
  [
    "おもな言語 (main) が、その国で出す言語の中に無い", // 調査の値がある国では、英語のほかは調査の値だけを出す
    `SELECT id, name, main FROM countries c WHERE (main <> '' OR id IN (SELECT country_id FROM country_languages))
       AND NOT EXISTS (SELECT 1 FROM country_spoken WHERE country_id = c.id AND language_id = main)
       AND NOT EXISTS (SELECT 1 FROM country_languages WHERE country_id = c.id AND language_id = main
         AND (main = 'en' OR c.id NOT IN (SELECT country_id FROM country_spoken)))`,
  ],
  ["どこにも出てこない言語", "SELECT id, name FROM languages WHERE id NOT IN (SELECT language_id FROM country_languages UNION SELECT language_id FROM country_spoken UNION SELECT language_id FROM world_languages)"],
];

// 世界のことば地図 (scripts/world-page.mjs) が使う形
function worldMap(db) {
  const all = (sql) => db.prepare(sql).all();
  const surveyed = new Map(all("SELECT e.*, s.skill FROM country_english e JOIN language_surveys s ON s.id = e.survey_id").map((r) => [r.country_id, r]));
  const spoken = Map.groupBy(all("SELECT * FROM country_spoken"), (r) => r.country_id);
  const estimates = Map.groupBy(all("SELECT * FROM country_languages"), (r) => r.country_id);
  const countries = all("SELECT * FROM countries ORDER BY population DESC, id").map((c) => {
    const rows = estimates.get(c.id) ?? [];
    const estimate = rows.find((r) => r.language_id === "en");
    const survey = surveyed.get(c.id);
    // 英語の割合は、調査の値、使ってよい推計の順に選ぶ。どちらも無ければ、理由 (why) を添えて null
    let english = { percent: null, why: estimate?.unused ?? "" };
    if (survey) english = { percent: survey.percent, survey: survey.survey_id, note: survey.note, write: survey.skill === "write" };
    else if (estimate && !estimate.unused) english = { percent: estimate.percent };
    // ほかの言語は、調査の値があれば、それだけを使う。割合の分からない言語 (0) は null にする
    const others = spoken.get(c.id);
    const official = (language) => rows.find((r) => r.language_id === language)?.official ?? 0;
    const languages = (others ?? rows.filter((r) => r !== estimate)).map((r) => [r.language_id, r.percent || null, official(r.language_id)]);
    if (english.percent !== null || official("en") || c.main === "en") languages.push(["en", english.percent, official("en")]);
    // 割合の分からない言語は、おもな言語なら先頭に、ほかは 3 割の人が話すと見た所に並べる
    const place = ([language, percent]) => percent ?? (language === c.main ? 101 : 30);
    return { ...c, english, others: others?.[0].survey_id, spoken: languages.sort((a, b) => place(b) - place(a)) };
  });
  return {
    languages: Object.fromEntries(all("SELECT * FROM languages").map((l) => [l.id, l.name])),
    surveys: Object.fromEntries(all("SELECT * FROM language_surveys").map(({ id, ...s }) => [id, s])),
    speakers: all("SELECT * FROM world_languages ORDER BY total DESC"),
    countries,
  };
}

export function buildData(dir = join(ROOT, "data")) {
  const db = new DatabaseSync(":memory:"); // 外部キーの検査は既定で有効
  try {
    db.exec(readFileSync(join(dir, "schema.sql"), "utf8"));
    db.exec("BEGIN"); // 1 行ずつ確定すると遅い。検査は、行を入れるたびに効く
    for (const table of TABLES) loadTable(db, dir, table);
    db.exec("COMMIT");
    for (const [message, sql] of RULES) {
      const bad = db.prepare(sql).all();
      if (bad.length > 0) throw new Error(`${message}: ${JSON.stringify(bad.slice(0, 5))}`);
    }

    const senses = Map.groupBy(
      db.prepare("SELECT * FROM senses ORDER BY word_id, no").all(),
      (s) => s.word_id
    );
    const links = new Map();
    for (const { a_id, b_id, type } of db.prepare("SELECT * FROM links").all()) {
      for (const [from, to] of [[a_id, b_id], [b_id, a_id]]) {
        if (!links.has(from)) links.set(from, {});
        (links.get(from)[type] ??= []).push(to);
      }
    }
    const lists = Map.groupBy(db.prepare("SELECT * FROM lists").all(), (l) => l.word_id);
    const unitOf = new Map(db.prepare("SELECT * FROM units").all().map((u) => [u.word_id, u]));
    const etymology = new Map(
      db.prepare("SELECT * FROM etymology").all().map((e) => [e.word_id, { path: e.path, note: e.note, parts: [] }])
    );
    for (const p of db.prepare("SELECT * FROM word_parts ORDER BY word_id, no").all()) {
      etymology.get(p.word_id).parts.push(p.part);
    }
    const readings = Map.groupBy(db.prepare("SELECT * FROM pronunciations ORDER BY word_id, pos").all(), (p) => p.word_id);
    const tech = new Map(db.prepare("SELECT * FROM path_words WHERE path = 'tech'").all().map((p) => [p.word_id, p.note]));
    const tips = new Map(db.prepare("SELECT * FROM tips").all().map(({ word_id, kind, text }) => [word_id, { kind, text }]));
    const cores = new Map(db.prepare("SELECT * FROM cores").all().map((c) => [c.word_id, c.core]));
    const members = Map.groupBy(db.prepare("SELECT * FROM group_words ORDER BY group_id, no").all(), (m) => m.group_id);
    const groups = db.prepare("SELECT * FROM word_groups ORDER BY id").all().map(({ id, ...g }) => ({
      ...g,
      words: members.get(id).map((m) => [m.word_id, m.sense, m.note]),
    }));
    const parts = Object.fromEntries(
      db.prepare("SELECT * FROM parts").all().map(({ part, ...rest }) => [part, rest])
    );
    const words = db.prepare("SELECT * FROM words ORDER BY id").all().map(({ id, word }) => {
      const own = senses.get(id);
      const on = Object.fromEntries((lists.get(id) ?? []).map((l) => [l.list, l.value]));
      const { unit, position } = unitOf.get(id);
      return {
        id,
        english: word,
        japanese: own.slice(0, 2).map((s) => s.ja).join("、"), // 問題と一覧に出す和訳。3 つ目からの意味は、広がりの図だけに出す
        core: cores.get(id) ?? null,
        example: own[0].example,
        exampleJa: own[0].example_ja,
        senses: own.map((s) => ({ pos: s.pos, ja: s.ja, how: s.how, example: s.example, exampleJa: s.example_ja })),
        links: links.get(id) ?? {},
        cefr: on["CEFR-J"] ?? on.Octanove ?? null,
        toeic: "TSL" in on,
        toefl: "NAWL" in on,
        basic: "NGSL" in on,
        tech: tech.get(id) ?? null, // 技術の文書での意味。"" はふだんの意味と同じ
        tip: tips.get(id) ?? null,
        unit,
        position,
        ipa: (readings.get(id) ?? []).map((r) => [r.pos, r.ipa]), // 1 つ目は、最初に出す意味の読み。品詞で変わる語は [品詞, 読み] が続く
        etymology: etymology.get(id) ?? null,
      };
    });
    const wordById = new Map(words.map((w) => [w.id, w]));
    const splitSense = new Map(db.prepare("SELECT * FROM word_splits").all().map((s) => [s.word_id, s.sense]));
    for (const w of words) {
      if (!w.etymology) continue;
      const family = new Map((w.links.family ?? []).map((id) => [wordById.get(id).english.toLowerCase(), wordById.get(id)]));
      w.etymology.split = splitWord({ ...w, note: w.etymology.note }, w.etymology.parts.map((p) => [p, parts[p]]), family, splitSense.get(w.id));
      w.etymology.note = showNote(w.etymology.note, w.etymology.split);
    }
    // NGSL (基本語) → TSL → NAWL の順に、リストの中の順位で並べる
    const base = { NGSL: 0, TSL: 1e5, NAWL: 2e5 };
    const rank = new Map();
    for (const [id, list] of lists) {
      for (const l of list) if (l.list in base) rank.set(id, Math.min(rank.get(id) ?? Infinity, base[l.list] + Number(l.value)));
    }
    const near = new Map();
    for (const g of groups.filter((x) => x.kind !== "set")) {
      for (const [id] of g.words) near.set(id, [...(near.get(id) ?? []), ...g.words.map((w) => w[0]).filter((x) => x !== id)]);
    }
    const order = studyOrder(words, rank, near);
    for (const w of words) w.order = order.get(w.id);
    const examples = Map.groupBy(
      db.prepare("SELECT * FROM grammar_examples ORDER BY grammar_id, no").all(),
      (e) => e.grammar_id
    );
    const grammarRows = db.prepare("SELECT * FROM grammar ORDER BY id").all().map((g) => ({
      ...g,
      examples: examples.get(g.id).map(({ en, ja, also }) => (also ? { en, ja, also } : { en, ja })),
    }));
    const group = (table) => Map.groupBy(db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all(), (r) => r.grammar_id);
    const map = grammarMap(grammarRows, group("grammar_needs"), group("grammar_parts"));
    const grammar = grammarRows
      .map((g) => ({ ...g, ...map.get(g.id) }))
      .sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || a.row - b.row || a.role - b.role || a.id - b.id);
    const aliases = Object.fromEntries(
      db.prepare("SELECT * FROM aliases").all().map((a) => [a.old_id, a.word_id])
    );
    return { words, aliases, parts, grammar, groups, world: worldMap(db) };
  } finally {
    db.close();
  }
}

// 最初の画面で使う軽い一覧の 1 行 (src/data/wordIndex.js が読む)
export const indexRow = (w) => [w.id, w.cefr, w.order, (w.toeic && 1) | (w.toefl && 2) | (w.basic && 4) | (w.tech !== null && 8)];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { words, parts, grammar, aliases, groups } = buildData();
    writeFileSync(join(ROOT, "src/data/words.generated.json"), JSON.stringify({ words, parts }));
    writeFileSync(join(ROOT, "src/data/index.generated.json"), JSON.stringify({ aliases, words: words.map(indexRow) }));
    writeFileSync(join(ROOT, "src/data/grammar.generated.json"), JSON.stringify(grammar));
    writeFileSync(join(ROOT, "src/data/groups.generated.json"), JSON.stringify(groups));
    console.log(`単語データ: ${words.length} 語、意味の仲間 ${groups.length} 組、文法 ${grammar.length} 項目`);
  } catch (e) {
    console.error(`単語データの誤り: ${e.message}`);
    process.exit(1);
  }
}
