// 読み物の目次 (guide/) に並べる札。章 (guide/*.md) の札は章の題・問い・絵から作るので、ここには章でないページを書く。
// 並びは目次に出る順。art は中身を表す小さな絵 (幅 200、高さ 84)
const base = (d) => `<path class="line base" d="${d}"/>`;
const curve = (color, d) => `<path class="line ${color}" d="${d}"/>`;
const dot = (color, x, y, r) => `<circle class="solid ${color}" cx="${x}" cy="${y}" r="${r}"/>`;
const ring = (color, x, y) => `<circle class="${color}" cx="${x}" cy="${y}" r="28"/>`;
const block = (color, x, y, width) => `<rect class="solid ${color}" x="${x}" y="${y}" width="${width}" height="20" rx="7"/>`;

export const BEFORE = [
  {
    slug: "overlap",
    title: "試験と実際の英語の重なり",
    note: "会話の 86% は、学校・TOEIC・TOEFL の重なる所。どの文法を重点的にやるかも。",
    art: ring("c1", 100, 31) + ring("c2", 84, 53) + ring("c3", 116, 53),
  },
  {
    slug: "how-many-words",
    title: "何語覚えればよい？",
    note: "2,400 語で、会話の 94%。みんなが実際に何語知っているかも。",
    art: base("M24 76H176") + curve("c1", "M24 70C44 30 70 18 176 10") + dot("c2", 70, 26, 7),
  },
  {
    slug: "countries",
    title: "日本とほかの国の、差と共通点",
    note: "始める学年、授業の時間、習う語の数、知っている語の数を並べました。",
    art: base("M24 14H176M24 33H176M24 52H176M24 71H176") + dot("c1", 146, 14, 7) + dot("c1", 112, 33, 7) + dot("c1", 128, 52, 7) + dot("c2", 62, 71, 7),
  },
  {
    slug: "world-map",
    title: "世界のことば地図",
    note: "国を押すと、話されている言語と、英語を話す人の割合が出ます。",
    art: `<circle class="line base" cx="100" cy="42" r="33"/>${base("M67 42H133M100 9C80 28 80 56 100 75M100 9C120 28 120 56 100 75")}${dot("c1", 88, 27, 8)}${dot("c2", 117, 34, 8)}${dot("c3", 103, 58, 8)}`,
  },
  {
    slug: "connect",
    title: "何とつなげると覚えやすい？",
    note: "語源・絵・場面・カタカナ語。効くつなげ方と、逆効果になるつなげ方。",
    art: base("M100 42L44 18M100 42L156 18M100 42L44 68M100 42L156 68") + dot("c2", 100, 42, 15) + dot("c1", 44, 18, 10) + dot("c3", 156, 18, 10) + dot("c3", 44, 68, 10) + dot("c1", 156, 68, 10),
  },
  {
    slug: "japanese-learners",
    title: "日本人がつまずきやすい所",
    note: "語順・説明の位置・主語などを、6 つの言語で比べます。",
    art: base("M114 27L152 57M152 27L104 57") + block("", 22, 7, 44) + block("c3", 74, 7, 62) + block("c2", 144, 7, 34) + block("", 22, 57, 44) + block("c2", 74, 57, 40) + block("c3", 122, 57, 56),
  },
  {
    slug: "pronunciation",
    title: "発音の進め方",
    note: "先に直す 5 つの音を、横から見た口の図で。",
    art: `<text x="48" y="58">l</text><text x="112" y="58">r</text>${curve("c3", "M70 26Q84 42 70 58M144 26Q158 42 144 58M156 16Q178 42 156 68")}`,
  },
  {
    slug: "imagery",
    title: "イメージの使い方",
    note: "前置詞の図と、絵や場面で覚えるとよい所。",
    art: `<rect class="line base" x="30" y="16" width="52" height="52" rx="8"/>${base("M116 56H176")}${dot("c2", 56, 42, 9)}${dot("c2", 146, 44, 9)}`,
  },
  {
    slug: "approach",
    title: "理由から始める、英語の学び方",
    note: "なぜ → どこで詰まる → 何から → どう練習 → 本物で試す。",
    art: base("M24 66L62 40L100 52L138 24L176 16") + dot("c1", 24, 66, 8) + dot("c1", 62, 40, 8) + dot("c1", 100, 52, 8) + dot("c1", 138, 24, 8) + dot("c2", 176, 16, 10),
  },
  {
    slug: "research",
    title: "調べて分かったこと",
    note: "単語はいつ復習すると残るか。会話ができても、読むと詰まるのはなぜか。",
    art: `${base("M40 76H160")}<rect class="solid c2" x="58" y="14" width="30" height="62" rx="6"/><rect class="solid" x="112" y="48" width="30" height="28" rx="6"/>`,
  },
  {
    slug: "grammar-map",
    title: "英文法を学ぶ順番の地図",
    note: "58 項目の、先に分かっていると楽な順。",
    art: base("M100 14L56 42M100 14L144 42M56 42L56 70M144 42L100 70M144 42L166 70") + dot("c2", 100, 14, 9) + dot("c1", 56, 42, 8) + dot("c1", 144, 42, 8) + dot("c3", 56, 70, 7) + dot("c3", 100, 70, 7) + dot("c3", 166, 70, 7),
  },
];

// 背景ガイドの章の前に置く
export const HISTORY = {
  slug: "history",
  title: "英語の歴史",
  note: "地図と 1 つの例文でたどる、1,500 年。",
  art: base("M24 58H176") + curve("c1", "M40 52C56 20 84 20 98 50") + curve("c2", "M98 52C112 26 138 26 152 50") + dot("c1", 40, 58, 8) + dot("c2", 98, 58, 8) + dot("c3", 152, 58, 8),
};
