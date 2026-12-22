// AI に聞くためのリンク。質問の文を入力欄に入れた状態で開く。このサイトからは何も送らず、送るかどうかは使う人が決める
const MAX = 1500; // 長すぎる URL は開けないことがある

const lines = (...list) => list.filter(Boolean).join("\n");
const ROLE = "日本語で教えてください。英語を勉強中の日本人です。";

export function wordPrompt(word, picked) {
  return lines(
    `英単語 ${word.english} (${word.japanese}) について、${ROLE}`,
    `例文: ${word.example} (${word.exampleJa})`,
    word.tech && `技術の文書では「${word.tech}」の意味で使われます。`,
    picked && `4 択で「${picked.english} (${picked.japanese})」を選んで間違えました。違いも教えてください。`,
    "使い方のコツ、似た語との違い、覚え方を短くお願いします。"
  );
}

export function grammarPrompt(item, mistake) {
  return lines(
    `英文法の「${item.title}」について、${ROLE}`,
    `形: ${item.structure}`,
    `例文: ${item.examples[0].en}`,
    mistake
      ? `「${mistake.ja}」を「${mistake.mine}」と並べて間違えました (正解は「${mistake.right}」)。なぜ違うのか、短く説明してください。`
      : "どんな場面で使うのか、日本人が間違えやすい所はどこかを、短く説明してください。"
  );
}

export function sentencePrompt(sentence, point) {
  return lines(`次の英文の読み方について、${ROLE}`, sentence, `「${point}」で詰まりました。前から読む手順を短く説明して、似た文を 2 つ出してください。`);
}

// 学習のタネ。読むためのものは読み方を、話すためのものは会話の練習を頼む
export const seedPrompt = (path, seed) =>
  lines(
    `学ぶ理由は「${path.label}」です。${ROLE}`,
    `今日の一文: ${seed.en} (${seed.ja})`,
    path.aim === "speak"
      ? "この一文を使う場面で、英語の短い会話の相手をしてください。1 回に 1 文だけ話し、私の英語の間違いを直してください。"
      : "この文と同じ形の文を 3 つ出してください。私が日本語で意味を答えるので、合っているかを教えてください。"
  );

export const pagePrompt = (title, url) =>
  lines(`「${title}」というページ (${url}) を読んで、${ROLE}`, "このページのテーマについて、大事な点を 3 つにまとめてください。そのあと、私の質問に答えてください。");

export function aiLinks(text) {
  const chars = [...text]; // 絵文字などを途中で割ると、URL にできない
  const q = encodeURIComponent(chars.length > MAX ? `${chars.slice(0, MAX - 1).join("")}…` : text);
  return [["Claude", `https://claude.ai/new?q=${q}`], ["ChatGPT", `https://chatgpt.com/?q=${q}`]];
}
