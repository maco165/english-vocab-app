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

// 覚えた語を、自分のことに使ってみる
export function practicePrompt(word) {
  return lines(
    `英単語 ${word.english} (${word.japanese}) を使って、自分のことを英語で 1 文言う練習をします。${ROLE}`,
    "次に私が文を送ります。通じるかどうかを先に教えて、直すとよい所を 1 つだけ、日本語で短く教えてください。",
    "まず、私が答えやすい質問を英語で 1 つしてください。"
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

// 会話の練習。形をしぼり、やることを決め、直してもらう (Bibauw ほか 2022 で効果の大きかった作り)
export function conversationPrompt(conversation, item) {
  const { place, role } = conversation;
  return lines(
    "英会話の練習相手になってください。私は英語を勉強中の日本人です。",
    `場面: ${place} と似た場面`,
    `あなたの役: ${role.ai} / 私の役: ${role.you}`,
    `私がやりとげること: ${role.goal}`,
    `使えるようになりたい文法: ${item.title} (${item.structure})`,
    "進め方:",
    "- 英語で話す。1 回に 1〜2 文、中学生にも分かる単語で。私の返事を待つ",
    "- 私がその文法を使いたくなる質問や返事をする",
    "- 間違いは、いちばん大事な 1 つだけを、正しい言い方で短く直してから続ける",
    "- 5 往復したら終わりにして、良かった所を 1 つ、次に直す所を 1 つ、日本語で教える",
    `私の最初の一言: ${role.starter}`
  );
}

// 自分で言った文を、直してもらう
export const sayPrompt = (task) =>
  lines(
    `「${task.ja}」を英語で言う練習をしています。${ROLE}`,
    `模範は「${task.en}」です。私がこのあと書く文 (または声) が、同じ意味で通じるか、もっと自然な言い方があるかを短く教えてください。`
  );

export const pagePrompt = (title, url) =>
  lines(`「${title}」というページ (${url}) を読んで、${ROLE}`, "このページのテーマについて、大事な点を 3 つにまとめてください。そのあと、私の質問に答えてください。");

export function aiLinks(text) {
  const chars = [...text]; // 絵文字などを途中で割ると、URL にできない
  const q = encodeURIComponent(chars.length > MAX ? `${chars.slice(0, MAX - 1).join("")}…` : text);
  return [["Claude", `https://claude.ai/new?q=${q}`], ["ChatGPT", `https://chatgpt.com/?q=${q}`]];
}
