// 英文の中の語を、収録語に結びつける。変化した形は、もとの形に戻して探す

// 規則では戻せない形 (よく出るものだけ)
const IRREGULAR = Object.fromEntries(
  `went gone:go came:come saw seen:see took taken:take gave given:give made:make got gotten:get said:say told:tell knew known:know thought:think
found:find felt:feel left:leave kept:keep held:hold brought:bring bought:buy taught:teach caught:catch wrote written:write spoke spoken:speak
began begun:begin broke broken:break chose chosen:choose drove driven:drive ate eaten:eat fell fallen:fall flew flown:fly forgot forgotten:forget
grew grown:grow heard:hear led:lead lost:lose met:meet paid:pay ran:run rode ridden:ride rose risen:rise sent:send shook shaken:shake shown:show
sat:sit slept:sleep spent:spend stood:stand stole stolen:steal swam swum:swim threw thrown:throw understood:understand wore worn:wear woke woken:wake
won:win built:build lent:lend sold:sell sang sung:sing drew drawn:draw drank drunk:drink children:child men:man women:woman feet:foot teeth:tooth
became become:become
people:person better best:good worse worst:bad lives:life leaves:leaf`
    .split(/\s+/)
    .reduce((rows, x) => {
      const [form, base] = x.split(":");
      rows.waiting.push(form);
      if (base) rows.list.push(...rows.waiting.splice(0).map((f) => [f, base]));
      return rows;
    }, { waiting: [], list: [] }).list
);

// 文の骨組みになる語。単語としては見せない
const SKIP = new Set(
  "a an the and or but so to of in on at by for from with as if is are was were be been am do does did have has had can could will would should may might must not no i you he she it we they me him her us them my your his its our their this that these those there here".split(" ")
);

// もとの形の候補を、ありそうな順に返す。e を補う形が先 (riding は ride で、rid ではない)、不規則な形は最後 (leaves は leave、leaf の順)
function* bases(word) {
  yield word;
  for (const [end, ...puts] of [["ies", "y"], ["ied", "y"], ["ier", "y"], ["iest", "y"], ["ing", "e", ""], ["ed", "e", ""], ["s", ""], ["es", ""], ["er", "e", ""], ["est", "e", ""], ["ly", ""]]) {
    if (word.length < end.length + 2 || !word.endsWith(end)) continue;
    const stem = word.slice(0, -end.length);
    for (const put of puts) yield stem + put;
    if (/([bdgklmnprt])\1$/.test(stem)) yield stem.slice(0, -1); // running → run
  }
  if (IRREGULAR[word]) yield IRREGULAR[word];
}

const tokens = (text) => text.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) ?? [];

// 短縮形は、前の語だけにする (Mom's → mom)。n't の付く語は、どれも骨組みの語なので空にする
const plain = (raw) => (/n['’]t$/.test(raw) ? "" : raw.replace(/['’](?:s|ll|re|ve|d|m)$/, ""));

// 1 語に当たる収録語。つないだ語が収録に無ければ、分けて探す (first-year → first、year)
function match(word, byText, own = {}) {
  if (SKIP.has(word)) return [];
  const found = [...bases(word)].map((b) => byText.get(b)).filter(Boolean);
  if (found.length === 0) return word.includes("-") ? word.split("-").flatMap((w) => match(w, byText, own)) : [];
  const hit = found.find((w) => w.english.toLowerCase() in own) ?? found[0];
  return SKIP.has(hit.english.toLowerCase()) ? [] : [hit];
}

export const findWords = (text, byText) => [...new Set(tokens(text).flatMap((raw) => match(plain(raw), byText)))];

// 文を、決まった言い方と単語に分ける。返すのは { phrase, ja, words } か { word, ja } の並び。
// 決まりは src/data/linePhrases.json に書く。phrases は、分けると意味が変わる言い方 → 意味。
// lines は 文 → { 語か言い方: その文での意味 } で、次のときだけ書く
//   いつもの意味 (1 番の意味か、phrases の意味) と違うとき
//   変化した形が、それ自体も収録語のとき。もとの語を書いて選ぶ (saw を のこぎり でなく see にする)
//   見せない語 (人の名前など)。意味を "" にする
export function findItems(text, byText, { phrases, lines }) {
  const own = lines[text] ?? {};
  const list = Object.keys(phrases).map((p) => [p, p.split(" ")]).sort((a, b) => b[1].length - a[1].length);
  const items = new Map();
  for (const part of text.split(/[.!?]\s/)) { // 言い方は、文の切れ目をまたがない (Thanks. You're … は thank you でない)
    const raws = tokens(part);
    for (let i = 0; i < raws.length; ) {
      // 変化した形も同じ言い方とみなす (looking for → look for)
      const hit = list.find(([, want]) => want.every((w, k) => raws[i + k] && [...bases(raws[i + k])].includes(w)));
      if (hit) {
        const [phrase, want] = hit;
        items.set(phrase, { phrase, ja: own[phrase] ?? phrases[phrase], words: findWords(phrase, byText) });
        i += want.length;
        continue;
      }
      for (const word of match(plain(raws[i]), byText, own)) {
        const ja = own[word.english.toLowerCase()] ?? word.senses[0].ja.split("、")[0];
        if (ja) items.set(word, { word, ja });
      }
      i++;
    }
  }
  return [...items.values()];
}
