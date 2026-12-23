// 端末の読み上げで使う声を選ぶ。話す人 (voice.js の VOICES と同じ 4 人) ごとに、左から順に、端末にある声を使う。
// 並びの先頭は使わない。Mac と iPhone は、わざとおかしくした声や、機械のような声も、英語の声として返す
const NAMES = [
  ["Samantha", "Microsoft Aria", "Microsoft Jenny", "Microsoft Zira", "Google US English"], // 米・女
  ["Alex", "Aaron", "Microsoft Guy", "Microsoft David", "Microsoft Mark", "Daniel", "Google UK English Male"], // 米・男。無ければ英・男
  ["Martha", "Microsoft Sonia", "Microsoft Hazel", "Karen", "Google UK English Female"], // 英・女。無ければ豪・女
  ["Daniel", "Microsoft Ryan", "Microsoft George", "Google UK English Male"], // 英・男
];

// 名前は https://github.com/readium/speech (json/filters) から。Albert〜Zarvox がおかしな声、Eddy からが機械のような声
const ODD =
  /\b(Albert|Bad ?News|Bahh|Bells|Boing|Bubbles|Cellos|Good ?News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Jacques|Reed|Rocko|Sandy|Shelley|Fred|Junior|Kathy|Ralph|eSpeak)\b/i;

function choose(voices, who) {
  for (const name of NAMES[who % NAMES.length]) {
    const known = voices.find((v) => v.name.startsWith(name));
    if (known) return known;
  }
  const usable = voices.filter((v) => !ODD.test(`${v.name} ${v.voiceURI}`)); // 名前は、端末の言葉に訳されていることがある
  return usable[who % usable.length];
}

// voices は speechSynthesis.getVoices() の一覧。使える声が無ければ undefined。
// 端末の中で作る声を先に使う。Chrome の Google や Edge の Online の声は、文を外へ送って作り、つながらない所では鳴らない
export function pickVoice(voices, who = 0) {
  const english = voices.filter((v) => /^en\b/i.test(v.lang.replace("_", "-"))); // Android は en_US と書く
  return choose(english.filter((v) => v.localService), who) ?? choose(english, who);
}
