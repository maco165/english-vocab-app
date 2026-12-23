// 何語覚えると、実際の英文の何割が分かるか。scripts/count-coverage.py で数えた値。静的なページ /how-many-words/ の中身
export const LEVELS = [
  { level: "A1", words: 1088, label: "小学校〜中学校の基本" },
  { level: "A2", words: 2360, label: "中学校まで" },
  { level: "B1", words: 4534, label: "高校まで" },
  { level: "B2", words: 7024, label: "大学・仕事" },
];

export const COVERAGE = [
  { name: "会話", known: [88.8, 94.4, 96.7, 97.8] },
  { name: "動画の語り (Vlog)", known: [87.5, 92.8, 95.9, 97.0] },
  { name: "旅行案内", known: [73.0, 83.6, 91.7, 94.4] },
  { name: "ニュース", known: [72.7, 83.0, 90.6, 94.0] },
  { name: "論文", known: [61.4, 74.6, 85.4, 90.2] },
];

// 実際に知っている語の数 (語族)。at は平均か、真ん中の人。from〜to は 10 人中 9 人が入る幅
export const KNOWN = [
  { name: "日本の大学生（3,449 人の平均）", at: 3715 },
  { name: "英語で育った 20 歳（真ん中の人）", at: 11100, from: 6100, to: 14900 },
  { name: "英語で育った 60 歳（真ん中の人）", at: 13400, from: 9000, to: 16700 },
];

// 英語の段階ごとに、よく使う 5,000 語のうち何語知っているか
export const LEVEL_SIZE = [
  { level: "A1", eiken: "3級", from: 0, to: 1500 },
  { level: "A2", eiken: "準2級", from: 1500, to: 2500 },
  { level: "B1", eiken: "2級", from: 2750, to: 3250 },
  { level: "B2", eiken: "準1級", from: 3250, to: 3750 },
  { level: "C1", eiken: "1級", from: 3750, to: 4500 },
  { level: "C2", eiken: "", from: 4500, to: 5000 },
];
