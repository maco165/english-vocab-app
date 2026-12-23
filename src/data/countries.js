// 日本とほかの国・地域の、英語の学び方の違いと共通点。静的なページ /countries/ の中身。
// 値は、公式の文書と論文の原文で確かめた (2026-12-23)。単位と条件の違いは、図の下に書く

// 義務教育の間に外国語を習う時間 (60 分 = 1 時間)。to は、年の週数などが決まっていない所の、多いほうの見積もり
export const HOURS = [
  { name: "中国", hours: 381, to: 571 },
  { name: "台湾", hours: 387, to: 430 },
  { name: "スウェーデン", hours: 480 },
  { name: "韓国", hours: 482 },
  { name: "日本", hours: 508 },
  { name: "フィンランド", hours: 513 },
  { name: "ノルウェー", hours: 588 },
  { name: "デンマーク", hours: 630 },
  { name: "ドイツ", hours: 801 },
  { name: "フランス", hours: 837 },
];

// 国の課程が求める語の数。小学校・中学校・高校の終わりまでの合計
export const SCHOOL_WORDS = [
  { name: "日本", dots: [650, 2350, 4500], text: "約 650 → 2,350 → 4,500" },
  { name: "台湾", dots: [300, 1200, 4500], text: "300 → 1,200 → 4,500" },
  { name: "中国（大学入試を受ける人）", dots: [500, 1600, 3100], text: "約 500 → 1,600 → 3,100" },
  { name: "韓国（英語Ⅱまで）", dots: [600, 1500, 2500], text: "600 → 1,500 → 2,500" },
];

// 英語を話すアメリカの外交官が、仕事で使えるようになるまでの週数
export const DISTANCE = [
  { name: "スペイン語・オランダ語・ノルウェー語", weeks: 24 },
  { name: "ロシア語・タイ語・ベトナム語", weeks: 44 },
  { name: "日本語・韓国語・中国語", weeks: 88 },
];

// 欧州の中学生 (おもに 14〜15 歳、2011 年)。media は、メディアで英語に触れる量 (0 = 一度も無い、4 = 週に数回)。
// ベルギーはフランス語圏。報告の図 58 の棒の高さを測って読み取った値。level は、読む・聞く・書くで B1 以上に届いた割合 (%、表 12)。side は名前を書く向き
export const MEDIA = [
  { name: "フランス", media: 1.32, level: 14, dub: true, side: "right" },
  { name: "スペイン", media: 1.45, level: 27, dub: true, side: "left" },
  { name: "ベルギー", media: 1.49, level: 29, dub: true, side: "top" },
  { name: "ポーランド", media: 1.79, level: 25, dub: true, side: "right" },
  { name: "ブルガリア", media: 2.27, level: 35, dub: true, side: "left" },
  { name: "オランダ", media: 2.33, level: 66, side: "left" },
  { name: "ギリシャ", media: 2.35, level: 48, side: "left" },
  { name: "ポルトガル", media: 2.36, level: 31, side: "right" },
  { name: "クロアチア", media: 2.38, level: 47, side: "right" },
  { name: "エストニア", media: 2.53, level: 61, side: "left" },
  { name: "スロベニア", media: 2.59, level: 54, side: "right" },
  { name: "スウェーデン", media: 2.62, level: 82, side: "left" },
  { name: "マルタ", media: 2.91, level: 82, side: "bottom" },
];

// 日本の中学 3 年生 (2023 年の全国調査)。授業やそのための学習以外で、英語を使う機会が十分にあったか
export const CHANCE = [
  { name: "当てはまる", share: 13.1, score: 59.1 },
  { name: "どちらかといえば当てはまる", share: 17.5, score: 49.4 },
  { name: "どちらかといえば当てはまらない", share: 25.2, score: 45.8 },
  { name: "当てはまらない", share: 43.0, score: 41.4 },
];

// 9 つの国・地域の課程のうち、はっきり書いてある所の数
export const SHARED = [
  { name: "聞く・話す・読む・書くを全部あつかう", count: 9 },
  { name: "つづりと音の対応を教える", count: 9 },
  { name: "やりとり・話し合いをする", count: 8 },
  { name: "たくさん・幅広く読む", count: 6 },
  { name: "覚える語の数を、段階で決める", count: 4 },
];

// 同じ種類の語彙テストでも、測れる上限と受けた人で、数字が大きく変わる。to がテストの上限
export const TESTS = [
  { name: "日本の、いろいろな大学生（3,427 人）", at: 3715, to: 8000 },
  { name: "日本の、英語を専攻する大学生（111 人）", at: 8136, to: 14000 },
  { name: "デンマークの大人（41 人。約半分は英語圏に住んだ経験）", at: 14527, to: 20000 },
  { name: "英語で育った大人（14 人）", at: 15971, to: 20000 },
];
