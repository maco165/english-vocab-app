// メニュー。アプリ (src/App.jsx) と静的なページ (scripts/build-guide.mjs) は、どちらもここから作る

// [画面, 名前, 行き先]
export const MENU = [
  ["quiz", "ホーム", ""],
  ["talk", "練習", "?page=talk"],
  ["words", "単語", "?page=words"],
  ["grammar", "文法", "?page=grammar"],
  ["guide", "読み物", "guide/"],
];

// 上の帯の右端に置く、GitHub のボタンの行き先
export const REPO = "https://github.com/maco165/english-vocab-app";

// 「練習」の中の切り替え。[画面, 名前]。最初の 1 つが、メニューの「練習」で開く画面
export const PRACTICES = [
  ["talk", "会話"],
  ["read", "読む"],
  ["sounds", "聞き分け"],
  ["review", "復習"],
  ["free", "自由練習"],
];

// 会話・文章・聞き分けの組・文法の項目の数。大きいデータを読まずに、ホームや Q&A に出すため (menu.test.mjs が実際の数と照らす)
export const TOTALS = { talk: 58, read: 44, sounds: 5, grammar: 58 };

const TAB = { find: "quiz", path: "quiz", stats: "settings", qa: "settings" };

// その画面を開いているときに、メニューのどれを光らせるか
export const tabOf = (page) => (PRACTICES.some(([key]) => key === page) ? "talk" : (TAB[page] ?? page));
