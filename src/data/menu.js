// メニュー。アプリ (src/App.jsx) と静的なページ (scripts/build-guide.mjs) は、どちらもここから作る

// [画面, 名前, 行き先]
export const MENU = [
  ["quiz", "ホーム", ""],
  ["talk", "練習", "?page=talk"],
  ["words", "単語", "?page=words"],
  ["grammar", "文法", "?page=grammar"],
  ["guide", "読み物", "guide/"],
];

// 「練習」の中の切り替え。[画面, 名前, 行き先]。最初の 1 つが、メニューの「練習」で開く画面
export const PRACTICES = [
  ["talk", "会話", "?page=talk"],
  ["read", "読む", "?page=read"],
  ["sounds", "聞き分け", "?page=sounds"],
  ["review", "復習", "?page=review"],
  ["free", "自由練習", "?page=free"],
];

// 会話・文章・聞き分けの組の数。大きいデータを読まずに、ホームに出すため (menu.test.mjs が実際の数と照らす)
export const TOTALS = { talk: 58, read: 44, sounds: 5 };

const TAB = { find: "quiz", path: "quiz", stats: "settings", qa: "settings" };

// その画面を開いているときに、メニューのどれを光らせるか
export const tabOf = (page) => (PRACTICES.some(([key]) => key === page) ? "talk" : (TAB[page] ?? page));
