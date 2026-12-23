import assert from "node:assert/strict";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { GROUPS, PATHS, pathOf, seedOf } from "../data/paths.js";
import { cleanSettings } from "./backup.js";
import { EXAMS, learningOrder } from "./exams.js";
import { pathGoal, progress } from "./grammarGoals.js";

const { grammar, words } = buildData();

test("どの理由にも、目標・根拠・30 のタネがそろっている", () => {
  assert.equal(new Set(PATHS.map((p) => p.key)).size, PATHS.length);
  for (const g of GROUPS) assert.ok(PATHS.some((p) => p.aim === g.aim), g.label);
  for (const p of PATHS) {
    assert.ok(p.exam === null || p.exam in EXAMS, p.key);
    assert.equal(p.steps.length, 3);
    for (const s of p.steps) assert.ok(s.title && s.text && s.source && s.url.startsWith("https://"), s.title);
    assert.equal(p.seeds.length, 30);
    assert.equal(new Set(p.seeds.map((s) => s.en)).size, 30);
    for (const s of p.seeds) assert.ok(/^[\x20-\x7e]+$/.test(s.en) && s.ja && s.point && s.action, s.en);
  }
});

test("タネは日ごとに変わり、30 日で一回りする", () => {
  const week = Array.from({ length: 30 }, (_, i) => seedOf(PATHS[0], 20000 + i));
  assert.equal(new Set(week).size, 30);
  assert.equal(seedOf(PATHS[0], 20030), week[0]);
});

test("技術の理由では、本文に書いた数の単語だけを出す", () => {
  const tech = pathOf("tech");
  const pool = learningOrder(words, "tech");
  assert.ok(tech.lead.includes(` ${pool.length} 語`) && tech.steps[0].text.includes(` ${pool.length} 語`));
  assert.ok(pool.every((w) => w.tech !== null));
});

test("理由のゴールは、並べた順に次の文法を出す", () => {
  const goal = pathGoal(pathOf("talk"));
  assert.equal(progress(grammar, {}, goal).next.id, goal.ids[0]);
  assert.equal(progress(grammar, { [goal.ids[0]]: [0, 1, 2] }, goal).next.id, goal.ids[1]);
  assert.equal(pathGoal(pathOf("exam")), null);
  assert.equal(pathGoal(null), null);
});

test("知らない理由は、決めていない扱いに戻る", () => {
  assert.equal(cleanSettings({ path: "tech" }).path, "tech");
  for (const path of ["other", 1, null, ["tech"]]) assert.equal(cleanSettings({ path }).path, "");
});
