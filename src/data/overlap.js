// 学校・TOEIC・学術の語彙リストの重なりと、実際の英語がどこに当たるか。scripts/count-overlap.py で数えた値。/overlap/ の中身
export const REGIONS = { STA: 2762, ST: 423, SA: 158, TA: 528, S: 1187, T: 634, A: 572 };

// 100 語のうち何語か。center は 3 つの重なり、name は人名・地名と間投詞、part は重なっていない所の合計、none はどのリストにも無い語
export const REAL = [
  { name: "会話", center: 85.8, title: 9.6, part: 2.3, none: 2.3 },
  { name: "動画の語り", center: 87.6, title: 6.5, part: 3.2, none: 2.7 },
  { name: "ニュース", center: 73.0, title: 15.9, part: 5.5, none: 5.6 },
  { name: "論文", center: 78.4, title: 5.5, part: 9.9, none: 6.2 },
];

// その段階までの文法だけでできている文の割合。null の項目は数えに入れていない
export const GRAMMAR_FIT = [
  { name: "会話", junior: 97.2, high: 99.0 },
  { name: "動画の語り", junior: 96.9, high: 99.3 },
  { name: "ニュース", junior: 87.5, high: 97.1 },
  { name: "論文", junior: 87.7, high: 99.7 },
];

// 学び方を比べた研究。kind は、どんな力を見たか
export const STUDY_METHODS = [
  { name: "間を空ける・思い出す", kind: "学習ぜんぱん", result: "10 の学び方を比べ、この 2 つがいちばん効いた。下線と要約は、いちばん低かった", source: "Donoghue と Hattie (2021)。242 の研究", url: "https://doi.org/10.3389/feduc.2021.581216" },
  { name: "たくさん読む", kind: "読む力", result: "中くらいの効果 (d = 0.46)", source: "Nakanishi (2015)。34 の研究、3,942 人", url: "https://doi.org/10.1002/tesq.157" },
  { name: "会話プログラムと話す", kind: "英語の力ぜんぱん", result: "中くらいの効果 (d = 0.58)", source: "Bibauw ほか (2022)。17 の研究", url: "https://doi.org/10.64152/10125/73488" },
  { name: "いろいろな声で聞き分ける", kind: "音を聞き取る力", result: "中〜大きい効果 (g = 0.67)", source: "Uchihara ほか (2025)。79 の研究", url: "https://doi.org/10.1017/s0272263125100879" },
  { name: "発音を教わる", kind: "発音", result: "大きい効果 (d = 0.80)", source: "Lee ほか (2015)。86 の報告", url: "https://doi.org/10.1093/applin/amu040" },
];
