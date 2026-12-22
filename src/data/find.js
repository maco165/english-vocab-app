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
