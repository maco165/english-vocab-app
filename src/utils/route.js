// 画面と URL の対応。どの画面も URL を持ち、戻る・再読み込み・読み物からのリンクで同じ画面が開く
// 右は、ブラウザーのタブに出す題。ホームは index.html の題のまま
const PAGES = {
  find: "どこで詰まっているか",
  progress: "進み具合",
  talk: "会話の練習",
  read: "読む練習",
  sounds: "音の聞き分け",
  review: "復習",
  free: "自由練習",
  words: "単語一覧",
  grammar: "文法",
  settings: "設定",
  qa: "Q&A",
};
export const titleOf = (page) => PAGES[page];

// 前の画面の名前。「あなたの道すじ」と「学習統計」は、進み具合の 1 つにまとめた。古いリンクも開けるようにする
const OLD = { path: "progress", stats: "progress" };

// ?page=words / ?page=map (意味の地図) / ?word=demand / ?grammar=13 / ?talk=13 / ?read=tech-03 (?read=tech は、その一覧)
export function readUrl(search) {
  const q = new URLSearchParams(search);
  if (q.has("word")) return { page: "words", word: q.get("word") };
  if (q.has("grammar")) return { page: "grammar", grammar: Number(q.get("grammar")) };
  if (q.has("talk")) return { page: "talk", talk: Number(q.get("talk")) };
  if (q.has("read")) return { page: "read", read: q.get("read") };
  if (q.get("page") === "map") return { page: "words", view: "map" };
  const page = OLD[q.get("page")] ?? q.get("page");
  return { page: Object.hasOwn(PAGES, page) ? page : "quiz" };
}

export function toUrl({ page, view, ...to }) {
  for (const key of ["word", "grammar", "talk", "read"]) if (to[key]) return `?${new URLSearchParams({ [key]: to[key] })}`;
  if (view === "map") return "?page=map";
  return page === "quiz" ? "./" : `?page=${page}`;
}
