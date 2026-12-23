import assert from "node:assert/strict";
import { test } from "node:test";
import { pickVoice } from "./deviceVoice.js";

const voice = (name, lang = "en-US", voiceURI = name) => ({ name, lang, voiceURI, localService: true });
const online = (name, lang) => ({ ...voice(name, lang), localService: false }); // 文を外へ送って作る声
const list = (names, lang) => names.map((name) => voice(name, lang));
const chosen = (voices) => [0, 1, 2, 3].map((who) => pickVoice(voices, who)?.name);

// Mac にはじめから入っている声。名前の順に並んで返る
const ODD = ["Albert", "Bad News", "Bahh", "Bells", "Boing", "Bubbles", "Cellos", "Good News", "Jester", "Organ", "Superstar", "Trinoids", "Whisper", "Wobble", "Zarvox"];
const ROBOT = ["Eddy (English (US))", "Flo (English (US))", "Fred", "Grandma (English (US))", "Junior", "Kathy", "Ralph", "Reed (English (US))"];
const mac = [
  ...list([...ODD, ...ROBOT, "Samantha"]), voice("Eddy (English (UK))", "en-GB"), voice("Daniel", "en-GB"),
  voice("Karen", "en-AU"), voice("Moira", "en-IE"), voice("Kyoko", "ja-JP"),
].sort((a, b) => a.name.localeCompare(b.name));

test("Mac では、おかしな声や機械のような声でなく、自然な声を、話す人ごとに変えて使う", () => {
  assert.equal(mac.find((v) => v.lang.startsWith("en")).name, "Albert"); // 並びの先頭は、おかしな声
  assert.deepEqual(chosen(mac), ["Samantha", "Daniel", "Karen", "Daniel"]);
  assert.deepEqual(chosen([...mac, voice("Aaron"), voice("Martha", "en-GB")]), ["Samantha", "Aaron", "Martha", "Daniel"]);
});

test("名前の分からない声しか無くても、おかしな声は選ばない", () => {
  const apple = "com.apple.speech.synthesis.voice.";
  const renamed = [voice("ベル", "en-US", `${apple}Bells`), voice("悪い知らせ", "en-US", `${apple}BadNews`), voice("いつもの声", "en-US", "com.apple.voice.compact.en-US.New")];
  assert.deepEqual(chosen(renamed), Array(4).fill("いつもの声")); // 名前が訳されていても、もとの名前で見分ける
  assert.deepEqual(chosen(list(ODD)), Array(4).fill(undefined)); // 声は決めず、言語だけを伝える
  assert.deepEqual(chosen([]), Array(4).fill(undefined)); // 一覧をまだ読み込んでいない
});

test("端末の中で作る声を先に使い、文を外へ送る声は、ほかに無いときだけ使う", () => {
  const google = [online("Google US English", "en-US"), online("Google UK English Female", "en-GB"), online("Google UK English Male", "en-GB")];
  assert.deepEqual(chosen([...google, ...mac]), chosen(mac));
  const windows = [
    ...list(["Microsoft David - English (United States)", "Microsoft Mark - English (United States)", "Microsoft Zira - English (United States)"]),
    voice("Microsoft Haruka - Japanese (Japan)", "ja-JP"), ...google,
  ];
  const [david, , zira] = windows.map((v) => v.name);
  assert.deepEqual(chosen(windows), [zira, david, zira, david]);
  assert.deepEqual(chosen(google), ["Google US English", "Google UK English Male", "Google UK English Female", "Google UK English Male"]);
});

test("Android のように、声の名前に人の名前が無くても、英語の声を選ぶ", () => {
  const android = [voice("日本語 日本", "ja_JP"), voice("英語 アメリカ合衆国", "en_US"), voice("英語 イギリス", "en_GB")];
  assert.deepEqual(chosen(android), ["英語 アメリカ合衆国", "英語 イギリス", "英語 アメリカ合衆国", "英語 イギリス"]);
});
