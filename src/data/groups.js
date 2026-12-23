// 意味の仲間。中身は data/word_groups.csv と group_words.csv から作る (npm run data)
import data from "./groups.generated.json";
import words from "./words";

const byId = new Map(words.map((w) => [w.id, w]));

const groups = data.map((g, id) => ({ ...g, id, words: g.words.map(([w, sense, note]) => ({ word: byId.get(w), sense, note })) }));
export default groups;

// 単語の id → 入っている仲間。意味の順に並べる
export const groupsOf = Map.groupBy(
  groups.flatMap((group) => group.words.map((member) => ({ group, member }))).sort((a, b) => a.member.sense - b.member.sense),
  (x) => x.member.word.id
);

// 仲間の中での、その語の意味合い。書いていなければ、和訳の 1 つ目で足りる語
export const meaningIn = ({ word, sense, note }) => note || word.senses[sense - 1].ja.split("、")[0];
