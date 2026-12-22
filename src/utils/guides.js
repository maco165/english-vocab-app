import chapters from "../data/guide.generated.json";

// その単語・文法に触れているガイドの章
export const guidesForWord = (id) => chapters.filter((c) => c.words.includes(id));
export const guidesForGrammar = (id) => chapters.filter((c) => c.grammar.includes(id));
