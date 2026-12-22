import assert from "node:assert/strict";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { FINDINGS, QUESTIONS, WALLS } from "../data/find.js";

test("どの問題も、詰まる所・合う絵・解説がそろっている", () => {
  const keys = WALLS.map((w) => w.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const q of QUESTIONS) {
    const name = q.parts.map((p) => p[0]).join(" ");
    assert.ok(keys.includes(q.wall) && q.wall !== "word", name);
    assert.equal(new Set(q.pics.map((p) => JSON.stringify(p))).size, 3, `${name}: 絵が重なっている`);
    assert.ok(q.pics[q.right], name);
    assert.equal(q.tell.filter((t) => t.act === "fix").length, 1, `${name}: 絵を直すのは 1 回`);
    assert.ok(q.tell.every((t) => t.text && t.sec >= 2), name);
    // 1 秒に 9 字までなら、流れても読み切れる
    for (const t of q.tell) assert.ok(t.text.length / t.sec <= 10, `${name}: 速い「${t.text}」`);
  }
});

test("案内する文法と、調査結果の出典がある", () => {
  const ids = new Set(buildData().grammar.map((g) => g.id));
  for (const w of WALLS) assert.ok(w.next === null || ids.has(w.next), w.name);
  for (const f of FINDINGS) assert.ok(f.fact && f.so && f.source && f.url.startsWith("https://"), f.big);
});
