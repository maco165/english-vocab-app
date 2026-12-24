import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// ブラウザの履歴のまね。entries が履歴、at がいまの所
let entries, at;
const url = (to = "") => new URL(to, entries[at].url).href;
const history = {
  get state() {
    return entries[at].state;
  },
  pushState(state, _, to) {
    entries = [...entries.slice(0, at + 1), { state, url: url(to) }];
    at += 1;
  },
  replaceState(state, _, to) {
    entries[at] = { state, url: url(to) };
  },
  back() {
    at -= 1;
  },
};
const location = {
  get href() {
    return entries[at].url;
  },
};
globalThis.window = { history, location };
const { leaveRun, move, push, startRun } = await import("./history.js");

const HOME = "https://example.com/app/";
const urls = () => entries.map((e) => e.url.replace(HOME, ""));
beforeEach(() => {
  entries = [{ state: null, url: HOME }];
  at = 0;
});

test("別の画面へ移ると、戻る先が 1 つ増える。同じ画面を開き直しても増えない", () => {
  move({ page: "words" });
  move({ page: "words" });
  move({ page: "grammar", grammar: 13 });
  assert.deepEqual(urls(), ["", "?page=words", "?grammar=13"]);
  history.back();
  assert.equal(location.href, `${HOME}?page=words`);
});

test("同じ画面をメニューから開き直すと、検索の語などは消えて最初から始まる", () => {
  move({ page: "words" });
  history.replaceState({ kept: { search: "run" } }, "", location.href);
  move({ page: "words" });
  assert.equal(history.state, null);
});

test("同じ画面の中で次へ進むと、元の所の状態が残り、戻るとそこへ戻る", () => {
  move({ page: "words", view: "map" });
  history.replaceState({ kept: { area: "動物" } }, "", location.href);
  push({ page: "words", word: "monkey" });
  assert.deepEqual(urls(), ["", "?page=map", "?word=monkey"]);
  history.back();
  assert.deepEqual(history.state, { kept: { area: "動物" } });
});

test("出題の途中で戻ると、始めた画面に戻る", () => {
  move({ page: "free" });
  startRun();
  startRun(); // 続けて始めても 1 つだけ
  assert.deepEqual(urls(), ["", "?page=free", "?page=free"]);
  leaveRun();
  assert.deepEqual([at, history.state], [1, null]);
});

test("出題の途中でほかの画面へ移ると、出題は履歴に残らない", () => {
  startRun();
  move({ page: "words" });
  assert.deepEqual(urls(), ["", "?page=words"]);
  history.back();
  assert.deepEqual([location.href, history.state], [HOME, null]);
});

test("出題の途中で、始めた画面をメニューから開くと、始めた所に戻る", () => {
  startRun();
  move({ page: "quiz" });
  assert.deepEqual([at, history.state], [0, null]);
});

test("履歴の書き換えを断られても、止まらない", (t) => {
  t.mock.method(console, "warn", () => {});
  t.mock.method(history, "pushState", () => {
    throw new DOMException("Attempt to use history.pushState() more than 100 times per 30 seconds", "SecurityError");
  });
  move({ page: "words" });
  assert.equal(console.warn.mock.callCount(), 1);
});
