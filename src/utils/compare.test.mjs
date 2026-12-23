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
