// 発音の進め方と、聞き分けの練習。静的なページ /pronunciation/ と、アプリの聞き分けの画面 (Sounds.jsx) で使う
import { VOICES } from "../utils/voice.js";

export const SOUND_STEPS = [
  {
    title: "目標を「通じる」に決める",
    text: "なまりが強くても、内容は十分に伝わることがあります。なまりの強さと、伝わりやすさは、別のものでした。ネイティブのような発音を目指さなくて大丈夫です。",
    source: "Munro と Derwing (1995、1999 年に再録)。要旨で確認",
    url: "https://doi.org/10.1111/0023-8333.49.s1.8",
  },
  {
    title: "通じにくくなる音から直す",
    text: "日本語を話す人 40 人ずつの 2 つの実験で、聞き手の分かりやすさを下げたのは、l と r、b と v のように、多くの単語を分けている子音の取り違えでした。全部の音を直す必要はありません。",
    source: "Suzukida と Saito (2019)。要旨で確認",
    url: "https://doi.org/10.1177/1362168819858246",
  },
  {
    title: "先に、耳を作る",
    text: "いろいろな声で聞き分ける練習は、聞き取る力をはっきり伸ばしました。79 の研究のまとめです。ただし、聞くだけで話す音まで良くなる分は小さめで、練習していない単語では約 4.5% でした。",
    source: "Uchihara ほか (2025)。話す力への効果は Uchihara ほか (2024)、31 の研究。どちらも要旨で確認",
    url: "https://doi.org/10.1017/s0272263125100879",
  },
  {
    title: "口の形を知って、直してもらう",
    text: "日本語を話す 65 人が r を練習した実験では、練習に「その場で直してもらう」を足した組だけが、はっきり良くなりました。練習だけの組の変化は、確かではありませんでした。",
    source: "Saito と Lyster (2011)。要旨で確認",
    url: "https://doi.org/10.1111/j.1467-9922.2011.00639.x",
  },
  {
    title: "一人のときは、機械に聞き取らせる",
    text: "音声認識を使う練習にも、中くらいの効果がありました。一人より、だれかと一緒のほうが効果は大きめでした。スマホの音声入力を英語にして、言った単語がそのまま出るかを見るだけでも試せます。",
    source: "Ngo ほか (2023)。15 の研究のまとめ。要旨で確認",
    url: "https://doi.org/10.1017/s0958344023000113",
  },
];

// 聞き分ける音の組。先に出すものほど、取り違えると通じにくい。how は口の形、mouths はその図 (mouths.js)
export const CONTRASTS = [
  {
    key: "l-r",
    label: "L と R",
    mouths: ["L", "R"],
    how: ["L は、舌の先を上の歯ぐきに付けたまま出す", "R は、舌の先をどこにも付けず、唇を少し丸める"],
    pairs: [["light", "right"], ["glass", "grass"], ["lead", "read"], ["long", "wrong"], ["collect", "correct"], ["fly", "fry"]],
  },
  {
    key: "b-v",
    label: "B と V",
    mouths: ["B", "V"],
    how: ["B は、唇を閉じてから開く", "V は、上の歯を下の唇に軽く当てて、息を出し続ける"],
    pairs: [["berry", "very"], ["best", "vest"], ["boat", "vote"], ["ban", "van"], ["curb", "curve"]],
  },
  {
    key: "s-th",
    label: "S と TH",
    mouths: ["S", "TH"],
    how: ["S は、舌を歯に当てずに息を出す", "TH は、舌の先を上の歯に軽く当てて息を出す"],
    pairs: [["sink", "think"], ["sick", "thick"], ["mouse", "mouth"], ["face", "faith"], ["sing", "thing"]],
  },
  {
    key: "h-f",
    label: "H と F",
    mouths: ["H", "F"],
    how: ["H は、口を開けて息だけを出す", "F は、上の歯を下の唇に当てて息を出す"],
    pairs: [["hat", "fat"], ["hall", "fall"], ["hold", "fold"], ["heel", "feel"], ["honey", "funny"]],
  },
  {
    key: "a-u",
    label: "hat と hut",
    mouths: ["hat", "hut"],
    how: ["hat の a は、口を横に広げて「ア」と「エ」の間", "hut の u は、口をあまり開けず、短く「ア」"],
    pairs: [["hat", "hut"], ["cap", "cup"], ["bag", "bug"], ["match", "much"], ["ankle", "uncle"]],
  },
];

// 組ごとの、使わない声。2 語の違いがはっきりしないと、正しく聞いても間違いになる。
// 公開している音声を 2 つの音声認識 (Whisper の base.en と small.en) に聞かせ、どちらかで、2 択で当たる割合が約 90% に届かなかった声
export const UNCLEAR = {
  "glass grass": ["bf_emma"],
  "berry very": ["bf_emma"],
  "boat vote": ["am_michael"],
  "ban van": ["am_michael", "bf_emma"],
  "curb curve": ["bf_emma"],
  "sick thick": ["af_heart"],
  "mouse mouth": ["af_heart"],
  "hat fat": ["bf_emma", "bm_george"],
  "heel feel": ["am_michael"],
  "hat hut": ["bf_emma", "bm_george"],
  "cap cup": ["bm_george"],
};

// その組で使う声 (voice.js の VOICES の番号)
export const voicesFor = (pair) => VOICES.map((_, i) => i).filter((i) => !UNCLEAR[pair.join(" ")]?.includes(VOICES[i]));
