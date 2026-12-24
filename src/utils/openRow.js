// 単語一覧の行を開いて出すか。押して開け閉めした語はそのとおりに。ほかは、打った語そのものと、1 語だけ見つかったときに開く。
// toggled は { 語の id: 開いたか }、text は検索の語 (小文字)、found は見つかった数
export const isOpenRow = (word, { toggled, text, found }) => toggled[word.id] ?? (found === 1 || word.english.toLowerCase() === text);
