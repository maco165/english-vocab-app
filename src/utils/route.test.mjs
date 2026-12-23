import assert from "node:assert/strict";
import { test } from "node:test";
import { MENU, PRACTICES } from "../data/menu.js";
import { readUrl, toUrl } from "./route.js";

test("どの画面も、URL から同じ画面に戻る", () => {
  const places = [
    ...["quiz", "find", "path", "talk", "read", "sounds", "review", "free", "words", "grammar", "settings", "stats", "qa"].map((page) => ({ page })),
    { page: "words", view: "map" },
    ...["demand", "ice cream", "C++", "café", "a & b"].map((word) => ({ page: "words", word })),
    { page: "grammar", grammar: 13 },
    { page: "talk", talk: 30 },
    { page: "read", read: "tech-03" },
    { page: "read", read: "tech" },
  ];
  assert.equal(new Set(places.map(toUrl)).size, places.length);
  for (const place of places) assert.deepEqual(readUrl(new URL(toUrl(place), "https://example.com/app/?page=qa").search), place);
});

test("ホームの URL には何も付かない", () => {
  assert.equal(new URL(toUrl({ page: "quiz" }), "https://example.com/app/?page=words").href, "https://example.com/app/");
});

test("知らない画面の名前なら、ホームを開く", () => {
  assert.deepEqual(readUrl("?page=nowhere"), { page: "quiz" });
  assert.deepEqual(readUrl("?utm_source=x"), { page: "quiz" });
});

test("メニューの行き先と練習の切り替えは、その画面を開く", () => {
  for (const [key, , href] of MENU.filter(([key]) => key !== "guide")) assert.deepEqual(readUrl(href), { page: key });
  for (const [key] of PRACTICES) assert.deepEqual(readUrl(toUrl({ page: key })), { page: key });
});
