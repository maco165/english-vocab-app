// 文法を「何をするためのものか」でまとめた 7 つ。番号は data/grammar.csv の role
export const ROLES = {
  1: { label: "文の骨組みを作る", short: "骨組み" },
  2: { label: "いつの話かを決める", short: "いつ" },
  3: { label: "気持ちや可能性を足す", short: "気持ち" },
  4: { label: "名詞をくわしくする", short: "名詞" },
  5: { label: "動詞を広げる", short: "動詞" },
  6: { label: "文と文をつなぐ", short: "つなぐ" },
  7: { label: "見せ方を変える", short: "見せ方" },
};

export const MAP_STAGES = [
  ["elementary", "小学校"],
  ["junior", "中学校"],
  ["high", "高校"],
  ["none", "発展（学習指導要領に記載なし）"],
];

// 「過去形 (Past Simple)」→「過去形」。文型は形が大事なので「第1文型 SV」と残す
export const shortTitle = (g) => g.title.replace(/^(第\d文型) \((\w+)\)$/, "$1 $2").replace(/\s*\([^()]*\)/g, "").replace(/ - /g, "・");
