import assert from "node:assert/strict";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { COMPARE, NOTES, ROLE_LABEL } from "../data/compare.js";
import { CONTRASTS, SOUND_STEPS } from "../data/sounds.js";

test("比較は 6 つの言語がそろい、同じ役目の部品でできている", () => {
  const ids = new Set(buildData().grammar.map((g) => g.id));
  for (const c of [...COMPARE, ...NOTES]) assert.ok(c.grammar === null || ids.has(c.grammar), c.id);
  for (const c of COMPARE) {
    assert.deepEqual(c.rows.map((r) => r.code), ["ja", "ko", "tr", "zh", "es", "en"], c.id);
    for (const r of c.rows) for (const [k, t] of r.parts) assert.ok(ROLE_LABEL[k] && t, `${c.id} ${r.lang}`);
  }
});

test("聞き分けの組は、別々の語で 5 組以上ある", () => {
  for (const c of CONTRASTS) {
    assert.ok(c.pairs.length >= 5 && c.how.length === 2, c.key);
    for (const [a, b] of c.pairs) assert.notEqual(a, b);
  }
  for (const s of SOUND_STEPS) assert.ok(s.source && s.url.startsWith("https://doi.org/"), s.title);
});

test("重なりと使われ方の数字が、ページの説明と合う", async () => {
  const { GRAMMAR_FIT, REAL, REGIONS } = await import("../data/overlap.js");
  const { USAGE } = await import("../data/usage.js");
  const { isFocus } = await import("../data/focus.js");
  assert.deepEqual(Object.keys(USAGE).map(Number).sort((a, b) => a - b), buildData().grammar.map((g) => g.id).sort((a, b) => a - b));
  for (const x of REAL) assert.ok(Math.abs(x.center + x.title + x.part + x.none - 100) < 0.3, x.name);
  assert.equal(REGIONS.S + REGIONS.ST + REGIONS.SA + REGIONS.STA, 4530);
  assert.equal(GRAMMAR_FIT[0].junior, 97.2);
  assert.ok(isFocus(13, "read") && !isFocus(13, "talk")); // 受け身は、ニュースで多く会話で少ない
  assert.ok(isFocus(41, "talk") && !isFocus(41, "read")); // 質問は、その逆
});
