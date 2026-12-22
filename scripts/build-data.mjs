// data/*.csv を SQLite の制約で検査し、アプリが読む JSON を作る。
// 使い方: node scripts/build-data.mjs (npm run dev / build の前に自動で動く)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./csv.mjs";

const ROOT = join(import.meta.dirname, "..");
const TABLES = ["words", "senses", "aliases"]; // 参照される表を先に入れる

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

// 制約では書けない、行をまたぐ決まり。1 行でも返れば誤り。
const RULES = [
  ["意味が 1 つも無い単語", "SELECT id, word FROM words WHERE id NOT IN (SELECT word_id FROM senses)"],
  ["意味の no が 1 からの連番でない単語", "SELECT word_id FROM senses GROUP BY word_id HAVING max(no) <> count(*)"],
  [
    "words.csv にも aliases.csv にも無い id (消した単語は aliases.csv に足す)",
    `WITH RECURSIVE n (id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM n WHERE id < (SELECT max(id) FROM words))
     SELECT id FROM n WHERE id NOT IN (SELECT id FROM words UNION SELECT old_id FROM aliases)`,
  ],
  ["やめた id が words.csv に残っている", "SELECT old_id FROM aliases WHERE old_id IN (SELECT id FROM words)"],
];

export function buildData(dir = join(ROOT, "data")) {
  const db = new DatabaseSync(":memory:"); // 外部キーの検査は既定で有効
  try {
    db.exec(readFileSync(join(dir, "schema.sql"), "utf8"));
    for (const table of TABLES) loadTable(db, dir, table);
    for (const [message, sql] of RULES) {
      const bad = db.prepare(sql).all();
      if (bad.length > 0) throw new Error(`${message}: ${JSON.stringify(bad.slice(0, 5))}`);
    }

    const senses = Map.groupBy(
      db.prepare("SELECT * FROM senses ORDER BY word_id, no").all(),
      (s) => s.word_id
    );
    const words = db.prepare("SELECT * FROM words ORDER BY id").all().map(({ id, word }) => {
      const own = senses.get(id);
      return {
        id,
        english: word,
        japanese: own.map((s) => s.ja).join("、"),
        example: own[0].example,
        exampleJa: own[0].example_ja,
      };
    });
    const aliases = Object.fromEntries(
      db.prepare("SELECT * FROM aliases").all().map((a) => [a.old_id, a.word_id])
    );
    return { words, aliases };
  } finally {
    db.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const data = buildData();
    writeFileSync(join(ROOT, "src/data/words.generated.json"), JSON.stringify(data));
    console.log(`単語データ: ${data.words.length} 語`);
  } catch (e) {
    console.error(`単語データの誤り: ${e.message}`);
    process.exit(1);
  }
}
