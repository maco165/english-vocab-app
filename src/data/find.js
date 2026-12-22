// 「どこで詰まっているかを見つける」の問題。読み違いごとに絵を 1 枚用意し、選んだ絵から詰まった所を推す。

// 詰まる所。next は、結果から案内する先 (文法集の id。無ければ今日の単語)
export const WALLS = [
  { key: "after-noun", name: "名詞の後ろの説明", hint: "taught by 〜 のように、後ろから説明する形", next: 36 },
  { key: "other-meaning", name: "知っている語の別の意味", hint: "run a restaurant の run", next: null },
  { key: "hidden-link", name: "隠れたつなぎ", hint: "the dog (that) the cat chased", next: 17 },
  { key: "word", name: "単語そのもの", hint: "意味を知らない語", next: null },
];

// parts: [文の一部, 役割]。verb は文の本当の動詞、chunk は読み違えやすいかたまり
// pics: 絵の種類と、人や動物の役割。right は合う絵の番号
// tell: 流れる解説。look は文の見せ方 (verb / hide / chunk / all)、act は絵の動き
export const QUESTIONS = [
  {
    wall: "after-noun",
    parts: [["The students"], ["taught by Mr. Sato", "chunk"], ["won", "verb"], ["the prize."]],
    pics: [
      { scene: "school", teacher: "kids", learner: "sato", winner: "kids" },
      { scene: "school", teacher: "sato", learner: "kids", winner: "kids" },
      { scene: "school", teacher: "sato", learner: "kids", winner: "sato" },
    ],
    right: 1,
    tell: [
      { text: "あなたには、こう見えていました。", sec: 2.6 },
      { look: "verb", text: "では、これについて説明します。本当の動詞は won だけです。", sec: 4 },
      { look: "hide", text: "taught by Mr. Sato をいったん隠すと、文の芯が残ります。「生徒が賞をもらった」。", sec: 5 },
      { look: "chunk", text: "隠した所は、どんな生徒かの説明。「佐藤先生に教わった」生徒です。", sec: 4.6 },
      { look: "all", text: "だから、教えているのは佐藤先生。賞をもらったのは生徒です。", sec: 4.4, act: "fix" },
      { look: "all", text: "この形は、会話ではめったに出ません。会話ができても読むと詰まる理由の 1 つです。", sec: 6.4, act: "freq" },
    ],
  },
  {
    wall: "other-meaning",
    parts: [["She"], ["ran", "chunk"], ["a small restaurant."]],
    pics: [{ scene: "shop", how: "dash" }, { scene: "shop", how: "eat" }, { scene: "shop", how: "own" }],
    right: 2,
    tell: [
      { text: "あなたには、こう見えていました。", sec: 2.6 },
      { look: "chunk", text: "では、これについて説明します。ran のすぐ後ろを見てください。", sec: 4 },
      { look: "chunk", text: "「走る」なら ran to a restaurant。ここには to がありません。", sec: 4.8 },
      { look: "chunk", text: "run の後ろに店や会社が来ると、「経営する」です。", sec: 4.4, act: "fix" },
    ],
  },
  {
    wall: "hidden-link",
    parts: [["The dog"], ["the cat chased", "chunk"], ["ran", "verb"], ["away."]],
    pics: [
      { scene: "chase", chaser: "cat", chased: "dog", runner: "dog" },
      { scene: "chase", chaser: "dog", chased: "cat", runner: "cat" },
      { scene: "chase", chaser: "cat", chased: "dog", runner: "cat" },
    ],
    right: 0,
    tell: [
      { text: "あなたには、こう見えていました。", sec: 2.6 },
      { look: "verb", text: "では、これについて説明します。本当の動詞は ran だけです。", sec: 4 },
      { look: "hide", text: "the cat chased をいったん隠すと、「犬が逃げた」が残ります。", sec: 4.6 },
      { look: "chunk", text: "隠した所は、どんな犬かの説明。つなぎの that が省かれた、「ネコが追いかけた」犬です。", sec: 5.4 },
      { look: "all", text: "だから、追われて逃げたのは犬です。", sec: 4, act: "fix" },
    ],
  },
];

// 名詞の後ろに分詞の説明が付く文が、100 文のうち何文あるか。scripts/count-gum.py で数えた値 (1.5% と 15.4%)
export const FREQUENCY = [["会話", 2], ["ニュース", 15]];

// トップに出す調査結果。so は、このアプリで実際にしていることだけを書く
export const FINDINGS = [
  {
    big: "8 語 → 20 語",
    fact: "会話の 1 文は平均で約 8 語、ニュースは約 20 語。読む英語は、話す英語より 2 倍以上長い。",
    so: "長い文のどこで迷うのかを、最初の 3 問で探します。",
    source: "英文資料 GUM の会話 1706 文とニュース 765 文を、当サイトで数えた値",
    url: "https://github.com/UniversalDependencies/UD_English-GUM",
  },
  {
    big: "先に選ぶ",
    fact: "当てずっぽうでも先に選んでから答えを見た人は、最初から答えを読んだ人より、単語をよく覚えていた。",
    so: "間違えて大丈夫です。説明より先に、選んでもらいます。",
    source: "Chua と Pan (2026)。絵と単語の選択問題で調べた 4 つの実験",
    url: "https://doi.org/10.1186/s41235-026-00708-y",
  },
  {
    big: "日を空ける",
    fact: "続けて復習するより、日を空けて復習するほうが覚えられる。間隔が長いほうが、あとまで残る。",
    so: "正解した単語は、1・3・7・14・30 日後にまた出します。",
    source: "Kim と Webb (2022)。48 の実験のまとめ",
    url: "https://doi.org/10.1111/lang.12479",
  },
  {
    big: "いつ、やる？",
    fact: "「〜したら、やる」と時と場面を決めた人は、目標だけの人より達成しやすい（語学に絞った研究ではありません）。",
    so: "設定から、学ぶ時刻をカレンダーに入れられます。",
    source: "Gollwitzer と Sheeran (2006)。94 の研究のまとめ",
    url: "https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions",
  },
  {
    big: "1 日休んでも",
    fact: "1 日抜けても、習慣づくりへの影響は小さい。何度も抜けると響く。",
    so: "連続日数は数えません。休んだ次の日は、そのまま続きから始められます。",
    source: "Lally ほか (2010)。毎日の習慣を 84 日記録した調査",
    url: "https://bps.org.uk/research-digest/how-form-habit",
  },
  {
    big: "約 200 時間",
    fact: "英語のレベルを 1 つ上げるのにかかる時間の目安。1 日 20 分なら、約 1 年 8 か月。",
    so: "先は長いので、1 日の量は少なく決めて、その日の分だけを見せます。",
    source: "ケンブリッジ大学英語検定機構の目安",
    url: "https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours",
  },
];
