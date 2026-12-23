import { USAGE } from "./usage.js";

// 実際の英文で、どの文法を重点的にやるか。USAGE の並びは [会話, 動画の語り, ニュース, 論文]
export const FOCUS = {
  talk: { label: "会話で多い", at: 0, min: 3 },
  read: { label: "ニュースで多い", at: 2, min: 5 },
};

export const isFocus = (id, key) => (USAGE[id]?.[FOCUS[key].at] ?? 0) >= FOCUS[key].min;

// 100 文に何文か。1 未満は「1 未満」と書く
export const perHundred = (n) => (n < 1 ? "1 未満" : `約 ${Math.round(n)}`);
