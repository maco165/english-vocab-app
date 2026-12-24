// 音声を作る英文の一覧を JSON で出す: [[声, 英文], …]。scripts/make-audio.py とテストが使う
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PATHS } from "../src/data/paths.js";
import { CONTRASTS, voicesFor } from "../src/data/sounds.js";
import { READING_VOICE, VOICES, voiceOf } from "../src/utils/voice.js";

const read = (name) => JSON.parse(readFileSync(join(import.meta.dirname, "../src/data", name), "utf8"));

export function audioList() {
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
  return [...new Map(list.map(([i, text]) => [`${i}|${text}`, [VOICES[i], text]])).values()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(audioList()));
