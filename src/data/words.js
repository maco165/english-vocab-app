// 中身は data/*.csv から作る (npm run data)。単語を直すときは CSV を直す。
import data from "./words.generated.json";

export const aliases = data.aliases;
export const parts = data.parts;
export default data.words;
