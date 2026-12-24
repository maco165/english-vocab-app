// 番号と分類だけの軽い一覧。最初の画面 (今日の分・設定・進み具合・Q&A) と記録の読み書きは、こちらを使う。
// 和訳や例文が要る画面だけが、大きい words.js を読む
import data from "./index.generated.json";

export const aliases = data.aliases;
export default data.words.map(([id, cefr, order, flags]) => ({
  id,
  cefr,
  order,
  toeic: Boolean(flags & 1),
  toefl: Boolean(flags & 2),
  basic: Boolean(flags & 4),
  tech: flags & 8 ? "" : null,
}));
