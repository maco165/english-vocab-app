import assert from "node:assert/strict";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { cleanSettings, DEFAULT_SETTINGS, exportText, parseBackup } from "./backup.js";
import { EXAMS, learningOrder } from "./exams.js";
import { studyPlanIcs } from "./ics.js";
import { cardStates, dayOf, dueIds, isMastered, planToday, step, studyDaysThisWeek } from "./srs.js";

const at = (day, hour = 12) => new Date(2027, 0, day, hour).getTime();
const today = (day) => dayOf(at(day));
const answer = (wordId, isCorrect, day, hour) => ({ wordId, isCorrect, timestamp: at(day, hour) });

test("予定日に正解するたび 1・3・7・14・30 日と空き、最後に覚えたになる", () => {
  let s;
  let day = 100;
  const gaps = [];
  for (let i = 0; i < 5; i++) {
    s = step(s, true, day);
    gaps.push(s.due - day);
    day = s.due;
  }
  assert.deepEqual(gaps, [1, 3, 7, 14, 30]);
  assert.ok(!isMastered(s));
  assert.ok(isMastered(step(s, true, day)));
});

test("予定日より前の正解では間隔が延びず、間違えると最初に戻る", () => {
  const first = step(undefined, true, 100);
  assert.deepEqual(step(first, true, 100), first);
  assert.deepEqual(step({ stage: 4, due: 100 }, false, 90), { stage: 0, due: 90 });
});

test("日付は端末の 0 時で変わる", () => {
  assert.equal(dayOf(at(2, 0)) - dayOf(at(1, 23)), 1);
});

test("間違えたままの語はその日の復習に出て、正解すると翌日まで出ない", () => {
  const wrong = [answer(1, false, 5)];
  assert.deepEqual(dueIds(cardStates(wrong), today(5)), [1]);
  const fixed = cardStates([...wrong, answer(1, true, 5, 13)]);
  assert.deepEqual(dueIds(fixed, today(5)), []);
  assert.deepEqual(dueIds(fixed, today(6)), [1]);
});

test("今日の分: 今日始めた数を引き、復習が溜まると新しい語が減る", () => {
  const ids = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(planToday(new Map(), ids, 10, today(5)).fresh.length, 10);
  const some = cardStates([1, 2, 3].map((id) => answer(id, true, 5)));
  assert.deepEqual(planToday(some, ids, 10, today(5)).fresh, [4, 5, 6, 7, 8, 9, 10]);
  const load = (n) => planToday(cardStates(ids.slice(0, n).map((id) => answer(id, true, 1))), ids, 10, today(5));
  assert.deepEqual([load(15).reviews.length, load(15).fresh.length], [15, 10]);
  assert.deepEqual([load(26).reviews.length, load(26).fresh.length], [26, 4]);
  assert.deepEqual([load(80).reviews.length, load(80).fresh.length], [30, 0]);
});

test("今日の分を解き終えたら、同じ日にはもう出ない", () => {
  const ids = Array.from({ length: 300 }, (_, i) => i + 1);
  for (const backlog of [0, 5, 26, 200]) {
    const results = ids.slice(0, backlog).map((id) => answer(id, true, 1));
    const first = planToday(cardStates(results), ids, 10, today(5));
    assert.ok(first.reviews.length + first.fresh.length <= 30);
    results.push(...[...first.reviews, ...first.fresh].map((id) => answer(id, true, 5)));
    assert.deepEqual(planToday(cardStates(results), ids, 10, today(5)), { reviews: [], fresh: [] }, `${backlog}`);
  }
});

test("今週は月曜から数える", () => {
  // 2027-01-03 は日曜、01-04 は月曜
  const results = [answer(1, true, 3), answer(1, true, 4), answer(2, true, 4), answer(1, true, 6)];
  assert.equal(studyDaysThisWeek(results, today(6)), 2);
});

test("書き出した記録は読み込むと元に戻り、壊れたファイルは読まない", () => {
  const results = [answer(1, true, 1), answer(2, false, 2)];
  const settings = { ...DEFAULT_SETTINGS, exam: "toeic", examDate: "2027-03-01" };
  const text = exportText(results, settings, { 1: [0, 2] }, new Date());
  assert.deepEqual(parseBackup(text, at(3)), { results, settings, grammarDone: { 1: [0, 2] } });
  const bad = (change) => {
    const data = JSON.parse(text);
    change(data);
    return parseBackup(JSON.stringify(data), at(3));
  };
  assert.equal(parseBackup("{"), null);
  assert.equal(parseBackup("null"), null);
  assert.equal(bad((d) => (d.app = "other")), null);
  assert.equal(bad((d) => (d.results[0].wordId = "1")), null);
  assert.equal(bad((d) => (d.results[1] = null)), null);
  assert.equal(bad((d) => (d.results[0].timestamp = 1e300)), null);
  assert.equal(bad((d) => (d.results[0].timestamp = at(5))), null);
  assert.notEqual(bad(() => {}), null);
  // 文法の記録が無い、前の版のファイルも読める
  assert.deepEqual(bad((d) => delete d.grammarDone).grammarDone, {});
  assert.deepEqual(bad((d) => (d.grammarDone = { x: [1], 2: "a", 3: [1, 1, "b", -1] })).grammarDone, { 3: [1] });
});

test("壊れた設定は、その項目だけ既定に戻る", () => {
  assert.deepEqual(cleanSettings(null), DEFAULT_SETTINGS);
  const s = cleanSettings({ dailyNew: 7, weeklyDays: 3, exam: "toString", examDate: "2027-02-30", colorMode: "dark" });
  assert.deepEqual(s, { ...DEFAULT_SETTINGS, weeklyDays: 3, colorMode: "dark" });
});

test("予定は次に来る曜日から始まる", () => {
  const now = new Date(2027, 0, 4, 21); // 月曜 21 時
  const ics = studyPlanIcs({ time: "20:00", days: [1, 3], now, uid: "x" });
  assert.match(ics, /DTSTART:20270106T200000\r\n/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE\r\n/);
  assert.match(studyPlanIcs({ time: "22:00", days: [0, 1, 2, 3, 4, 5, 6], now, uid: "x" }), /DTSTART:20270104T220000[^]*FREQ=DAILY/);
});

test("どの目標にも単語があり、易しい順に並ぶ", () => {
  const { words } = buildData();
  for (const [key, exam] of Object.entries(EXAMS)) {
    assert.ok(words.some(exam.match), key);
    assert.ok(words.filter(exam.match).every(exam.learn), key);
  }
  const order = learningOrder(words, "eiken-2").map((w) => w.cefr);
  assert.deepEqual(order, [...order].sort());
  assert.equal(learningOrder(words, "all").length, words.length);
});

test("始める段階より易しい語は、なくさずに最後へ回す", () => {
  const { words } = buildData();
  const all = learningOrder(words, "all");
  const from = learningOrder(words, "all", "B1");
  assert.equal(from[0].cefr, "B1");
  assert.equal(from.length, all.length);
  assert.equal(from.at(-1).cefr, "A2");
  assert.equal(all[0].cefr, "A1");
});

test("最初の画面の軽い一覧は、元のデータと同じ順番と分類になる", async () => {
  const { words } = buildData();
  const { indexRow } = await import("../../scripts/build-data.mjs");
  for (const w of words) {
    const [id, cefr, unit, position, flags] = indexRow(w);
    assert.deepEqual([id, cefr, unit, position], [w.id, w.cefr, w.unit, w.position]);
    assert.deepEqual([1, 2, 4, 8].map((f) => Boolean(flags & f)), [w.toeic, w.toefl, w.basic, w.tech !== null]);
  }
});
