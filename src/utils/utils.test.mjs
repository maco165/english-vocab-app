import assert from "node:assert/strict";
import { test } from "node:test";
import { buildData } from "../../scripts/build-data.mjs";
import { cleanSettings, DEFAULT_SETTINGS, exportText, parseBackup } from "./backup.js";
import { EXAMS, learningOrder } from "./exams.js";
import { studyPlanIcs } from "./ics.js";
import { isOpenRow } from "./openRow.js";
import { isAmbiguous, makeChoices, nuanceOf } from "./question.js";
import { cardStates, dayOf, dueIds, formFor, grammarDue, grammarForm, growth, isMastered, planToday, DAY_LIMIT, forecast, step, studyDaysThisWeek } from "./srs.js";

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
  assert.deepEqual([load(76).reviews.length, load(76).fresh.length], [76, 4]);
  assert.deepEqual([load(100).reviews.length, load(100).fresh.length], [80, 0]);
});

test("今日の分を解き終えたら、同じ日にはもう出ない", () => {
  const ids = Array.from({ length: 300 }, (_, i) => i + 1);
  for (const backlog of [0, 5, 76, 200]) {
    const results = ids.slice(0, backlog).map((id) => answer(id, true, 1));
    const first = planToday(cardStates(results), ids, 10, today(5));
    assert.ok(first.reviews.length + first.fresh.length <= 10 * DAY_LIMIT);
    results.push(...[...first.reviews, ...first.fresh].map((id) => answer(id, true, 5)));
    assert.deepEqual(planToday(cardStates(results), ids, 10, today(5)), { reviews: [], fresh: [] }, `${backlog}`);
  }
});

test("自由練習: まだ始めていない語は予定に入れず、始めた語も今日の量には数えない", () => {
  const ids = Array.from({ length: 300 }, (_, i) => i + 1);
  const free = (id, isCorrect, day) => ({ ...answer(id, isCorrect, day, 10), free: true });
  // 始めていない語は、間違えても復習に出ず、新しい単語として出る
  const many = ids.map((id) => free(id, id % 5 > 0, 5));
  assert.deepEqual(planToday(cardStates(many), ids, 10, today(5)), { reviews: [], fresh: ids.slice(0, 10) });
  // 始めた語を 100 語解いても、今日の新しい単語は減らない
  const learned = ids.slice(0, 100).flatMap((id) => [answer(id, true, 1), answer(id, true, 2), free(id, true, 4)]);
  assert.deepEqual(planToday(cardStates(learned), ids, 10, today(4)), { reviews: [], fresh: ids.slice(100, 110) });
  // 始めた語を間違えると、復習に戻る
  const wrong = cardStates([answer(1, true, 4), answer(1, true, 5), free(1, false, 6)]);
  assert.deepEqual(dueIds(wrong, today(6)), [1]);
  // あとで新しい単語として答えたら、その日から始まる
  assert.equal(cardStates([free(1, true, 5), answer(1, true, 9)]).get(1).firstDay, today(9));
});

test("復習が増えきっても、新しい単語は目標の 9 割より多く進み、設定に出す見込みもそれと合う", () => {
  const count = 900;
  const daily = 5; // 少ないほど、同じ語数でも上限に届いてからの日が長くなる
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  let seed = 7;
  const isRight = () => (seed = (seed * 48271) % 2147483647) / 2147483647 < 0.9;
  const results = [];
  const asked = [];
  let day = 0;
  for (let states = new Map(); states.size < count && day < 400; day++) {
    const plan = planToday(states, ids, daily, today(1 + day));
    asked.push(0);
    for (const id of [...plan.reviews, ...plan.fresh]) {
      const right = isRight();
      results.push(answer(id, right, 1 + day));
      if (!right) results.push(answer(id, true, 1 + day, 13));
      asked[day] += right ? 1 : 2;
    }
    states = cardStates(results);
  }
  assert.ok(count / day > daily * 0.9, `1 日 ${count / day} 語`);
  const { days, perDay } = forecast(count, daily);
  const last = asked.slice(-30).reduce((a, b) => a + b, 0) / 30;
  assert.ok(Math.abs(days - day) <= 3, `見込み ${days} 日、実際の決まりでは ${day} 日`);
  assert.ok(Math.abs(perDay - last) <= 4, `見込み ${perDay} 問、実際の決まりでは ${last} 問`);
});

test("今週は月曜から数える", () => {
  // 2027-01-03 は日曜、01-04 は月曜
  const results = [answer(1, true, 3), answer(1, true, 4), answer(2, true, 4), answer(1, true, 6)];
  assert.equal(studyDaysThisWeek(results, today(6)), 2);
});

test("書き出した記録は読み込むと元に戻り、壊れたファイルは読まない", () => {
  const results = [answer(1, true, 1), answer(2, false, 2), { ...answer(3, true, 2), free: true }];
  const settings = { ...DEFAULT_SETTINGS, exam: "toeic", examDate: "2027-03-01" };
  const practice = { read: { "tech-01": 3 }, sounds: { "b-v": 8 }, talked: [9], tried: ["OK."] };
  const text = exportText({ results, settings, grammarDone: { 1: [0, 2] }, grammarLog: [{ grammarId: 1, isCorrect: true, timestamp: at(1) }], practice }, new Date());
  assert.deepEqual(parseBackup(text, at(3)), { results, settings, grammarDone: { 1: [0, 2] }, grammarLog: [{ grammarId: 1, isCorrect: true, timestamp: at(1) }], practice });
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
  assert.deepEqual(bad((d) => delete d.practice).practice, { read: {}, sounds: {}, talked: [], tried: [] });
  assert.deepEqual(bad((d) => delete d.practice.sounds).practice, { ...practice, sounds: {} });
  assert.deepEqual(bad((d) => (d.practice = { read: { a: "3", b: 2 }, sounds: { a: -1, b: 10, c: 1.5, d: 0 }, talked: ["x", 1, 1], tried: 5 })).practice, { read: { b: 2 }, sounds: { d: 0 }, talked: [1], tried: [] });
  assert.deepEqual(bad((d) => delete d.grammarLog).grammarLog, []);
  assert.deepEqual(bad((d) => (d.grammarLog = [{ grammarId: "1" }, null, { grammarId: 2, isCorrect: true, timestamp: at(9) }])).grammarLog, []);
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
    const [id, cefr, order, flags] = indexRow(w);
    assert.deepEqual([id, cefr, order], [w.id, w.cefr, w.order]);
    assert.deepEqual([1, 2, 4, 8].map((f) => Boolean(flags & f)), [w.toeic, w.toefl, w.basic, w.tech !== null]);
  }
});

test("よく使う基本の語が、代名詞などを除いてそろっている", () => {
  const { words } = buildData();
  const have = new Set(words.map((w) => w.english.toLowerCase()));
  assert.deepEqual(["data", "energy", "community", "project", "user", "found"].filter((w) => !have.has(w)), []);
  assert.ok(words.filter((w) => w.basic).length > 2900);
});

test("新しい単語はよく使う語から出て、混ざりやすい語が 10 語の中に並ばない", () => {
  const data = buildData();
  const order = learningOrder(data.words, "all");
  const at = (word) => order.findIndex((w) => w.english === word);
  assert.ok(at("child") < 300 && at("world") < 300, `child ${at("child")} world ${at("world")}`);
  assert.ok(at("child") < at("period"));
  const alike = new Map(); // 単語の id → 似た意味・程度の仲間
  for (const g of data.groups.filter((x) => x.kind !== "set")) {
    for (const [id] of g.words) alike.set(id, [...(alike.get(id) ?? []), ...g.words.map((x) => x[0])]);
  }
  let close = 0;
  order.forEach((w, i) => {
    const near = order.slice(Math.max(0, i - 9), i).filter((x) => x.cefr === w.cefr).map((x) => x.id);
    if ([...(alike.get(w.id) ?? []), ...(w.links.synonym ?? []), ...(w.links.antonym ?? []), ...(w.links.confusable ?? [])].some((id) => near.includes(id))) close++;
  });
  assert.ok(close <= 5, `近い組 ${close}`);
});

test("文法の復習は、できた項目だけを、単語と同じ間隔で出す", () => {
  const ids = (...args) => grammarDue(...args).map((g) => g.id);
  const done = { 1: [0, 1, 2], 2: [0, 1], 3: [0, 1, 2], 4: [0, 1, 2] };
  const right = (grammarId, day) => ({ grammarId, isCorrect: true, timestamp: at(day) });
  const log = [right(1, 1), right(3, 1), right(3, 2)];
  assert.deepEqual(ids(done, log, today(1)), [4]); // 記録の無い 4 は、すぐ復習。2 はまだできていない
  assert.deepEqual(ids(done, [...log, right(4, 1)], today(2)), [1, 4]);
  assert.deepEqual(ids(done, [...log, right(4, 9)], today(5)), [1, 3]);
  assert.deepEqual(ids(done, [...log, right(4, 9), { grammarId: 1, isCorrect: false, timestamp: at(5) }], today(5)), [1, 3]);
  assert.deepEqual(grammarDue(done, log, today(5)).map((g) => g.stage), [1, 2, 0]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(grammarForm), ["choose", "choose", "order", "fix", "say", "order"]);
});

test("学び始めた語を、答えた日の順に積み上げる", () => {
  const states = new Map([[1, { firstDay: 100 }], [2, { firstDay: 100 }], [3, { firstDay: 102 }]]);
  assert.deepEqual(growth(states, 103), [2, 2, 3, 3]);
});

test("訳が 1 つでも同じなら、正解が 2 つになるとみなす", () => {
  const word = (id, ...ja) => ({ id, links: {}, senses: ja.map((ja) => ({ ja })) });
  assert.ok(isAmbiguous(word(1, "走る", "動く、経営する"), word(2, "経営する"))); // 2 番目からの意味も比べる
  assert.ok(isAmbiguous(word(1, "始める"), word(2, "始まる"))); // 漢字が同じ
  assert.ok(isAmbiguous(word(1, "たくさん", "（a lot で）とても"), word(2, "とても"))); // かっこの説明は比べない
  assert.ok(isAmbiguous({ ...word(1, "大きい"), links: { synonym: [2] } }, word(2, "広い")));
  assert.ok(!isAmbiguous(word(1, "走る", "動く"), word(2, "歩く", "進む")));
});

test("つづりの似た語は、もう覚えていれば選択肢に混ぜ、まだなら混ぜない", () => {
  const { words } = buildData();
  const adapt = words.find((w) => w.english === "adapt");
  const adopt = words.find((w) => w.english === "adopt");
  for (let i = 0; i < 20; i++) {
    const choices = makeChoices(adapt, words, new Set([adopt.id]));
    assert.equal(choices.length, 4);
    assert.ok(choices.includes(adopt) && choices.includes(adapt));
  }
  // 覚えた語が無いときは、今までどおり。毎回必ず出ることはない
  assert.ok(Array.from({ length: 20 }, () => makeChoices(adapt, words)).some((c) => !c.includes(adopt)));
});

test("最後の復習は、似た語の中から意味合いで選ぶ。似た語が足りなければ出さない", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((stage) => formFor({ stage })), ["en-ja", "en-ja", "ja-en", "cloze", "listen", "nuance"]);
  const [see, look, watch, stare, glance] = ["see", "look", "watch", "stare", "glance"].map((english, i) => ({ id: i + 1, english }));
  const group = (kind, list) => ({ kind, title: "見る", words: list.map((word) => ({ word, note: `意味合い ${word.id}` })) });
  const inside = (g, word) => [{ group: g, member: g.words.find((m) => m.word === word) }];
  const big = group("similar", [see, look, watch, stare, glance]);
  for (let i = 0; i < 20; i++) {
    const q = nuanceOf(glance, inside(big, glance), new Set([1, 2]));
    assert.equal(q.note, "意味合い 5");
    assert.equal(new Set(q.choices).size, 4);
    assert.ok([see, look, glance].every((w) => q.choices.includes(w))); // もう覚えた語から先に並べる
  }
  assert.equal(nuanceOf(see, inside(group("set", [see, look, watch]), see)), null);
  assert.equal(nuanceOf(see, inside(group("similar", [see, look]), see)), null);
  big.words[1].note = "目を向ける。look at の形で、Looking のようにも使う。overlook や lookout は別の語";
  assert.equal(nuanceOf(look, inside(big, look)).note, "目を向ける。＿＿ at の形で、＿＿ing のようにも使う。overlook や lookout は別の語"); // 答えを見せない
  big.words[4].note = "ほぼ同じ。書き言葉に多い";
  assert.equal(nuanceOf(glance, inside(big, glance)), null);
  for (const note of ["see と同じ意味で使う", "see のかたい言い方", "See を短くした、くだけた語"]) {
    big.words[3].note = note; // see の問題に並べると、正解が 2 つになる
    for (let i = 0; i < 20; i++) assert.ok(!nuanceOf(see, inside(big, see)).choices.includes(stare), note);
  }
  assert.ok(nuanceOf(stare, inside(big, stare), new Set([see.id])).choices.includes(see)); // 逆向きは、選択肢に残す
  assert.equal(nuanceOf(see), null);
});

test("単語一覧は、打った語そのものか、1 語だけ見つかった語を開いて出す", () => {
  const run = { id: 1, english: "Run" };
  const open = (toggled, text, found) => isOpenRow(run, { toggled, text, found });
  assert.deepEqual([open({}, "run", 12), open({}, "走る", 1), open({}, "ru", 12), open({}, "", 6130)], [true, true, false, false]);
  // 押して開け閉めした語は、そのとおりに
  assert.deepEqual([open({ 1: false }, "run", 12), open({ 1: true }, "", 6130)], [false, true]);
});

test("読み上げの速さは、選べる値だけを受け付ける", () => {
  assert.equal(cleanSettings({ speed: 0.6 }).speed, 0.6);
  for (const speed of [0, 5, "0.6", null, undefined]) assert.equal(cleanSettings({ speed }).speed, 1);
});
