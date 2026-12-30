// 「聞く」で鳴らす英文の一覧を JSON で出す: [[声, 英文, (単語だけ) 画面に出す発音記号], …]。scripts/make-audio.py とテストが使う
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PATHS } from "../src/data/paths.js";
import { CONTRASTS, voicesFor } from "../src/data/sounds.js";
import { filled, fixed, orderTask } from "../src/utils/grammarGoals.js";
import { READING_VOICE, VOICES, voiceOf } from "../src/utils/voice.js";
import { buildData } from "./build-data.mjs";

const read = (name) => JSON.parse(readFileSync(join(import.meta.dirname, "../src/data", name), "utf8"));

export function audioList({ words, grammar } = buildData()) {
  const list = [];
  for (const [key, voice] of Object.entries(READING_VOICE)) {
    for (const r of read(`readings/${key}.json`)) for (const l of r.lines) list.push([voice, l.en]);
  }
  for (const r of read("readings/talk.json")) for (const l of r.lines) list.push([voiceOf(l.en[0]), l.en.slice(3)]);
  for (const c of CONTRASTS) for (const pair of c.pairs) for (const i of voicesFor(pair)) for (const w of pair) list.push([i, w]);
  for (const p of PATHS.filter((x) => x.aim === "speak")) for (const s of p.seeds) list.push([0, s.en]);
  for (const c of read("conversations.json")) {
    for (const l of c.lines) list.push([voiceOf(l.who), l.en]);
    list.push([0, c.role.starter]);
  }
  for (const w of words) list.push([0, w.english, w.ipa[0][1]], ...w.senses.map((s) => [0, s.example]));
  for (const g of grammar) for (const ex of g.examples) list.push([0, orderTask(ex).answers[0]]);
  for (const t of read("grammarTasks.json")) for (const text of [t.notice.en, ...t.choose.map(filled), fixed(t.fix), t.say.en]) list.push([0, text]);
  for (const phrase of Object.keys(read("linePhrases.json").phrases)) list.push([0, phrase]);
  // 同じ声の同じ英文は 1 つにする。聞き分けの語は、組でそろえた作り方のまま使う (先に入れたほうを残す)
  const once = new Map();
  for (const [i, text, ...ipa] of list) if (!once.has(`${i}|${text}`)) once.set(`${i}|${text}`, [VOICES[i], text, ...ipa]);
  return [...once.values()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(audioList()));
