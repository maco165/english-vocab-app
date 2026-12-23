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
