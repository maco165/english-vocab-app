// 英文の中の語を、収録語に結びつける。変化した形は、もとの形に戻して探す

// 規則では戻せない形 (よく出るものだけ)
const IRREGULAR = Object.fromEntries(
  `went gone:go came:come saw seen:see took taken:take gave given:give made:make got gotten:get said:say told:tell knew known:know thought:think
found:find felt:feel left:leave kept:keep held:hold brought:bring bought:buy taught:teach caught:catch wrote written:write spoke spoken:speak
began begun:begin broke broken:break chose chosen:choose drove driven:drive ate eaten:eat fell fallen:fall flew flown:fly forgot forgotten:forget
grew grown:grow heard:hear led:lead lost:lose met:meet paid:pay ran:run rode ridden:ride rose risen:rise sent:send shook shaken:shake shown:show
sat:sit slept:sleep spent:spend stood:stand stole stolen:steal swam swum:swim threw thrown:throw understood:understand wore worn:wear woke woken:wake
won:win built:build lent:lend sold:sell sang sung:sing drew drawn:draw drank drunk:drink children:child men:man women:woman feet:foot teeth:tooth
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

function* bases(word) {
  yield word;
  if (IRREGULAR[word]) yield IRREGULAR[word];
  for (const [end, ...puts] of [["ies", "y"], ["ied", "y"], ["ier", "y"], ["iest", "y"], ["ing", "", "e"], ["ed", "", "e"], ["es", "", "e"], ["s", ""], ["er", "", "e"], ["est", "", "e"], ["ly", ""]]) {
    if (word.length <= end.length + 2 || !word.endsWith(end)) continue;
    const stem = word.slice(0, -end.length);
    for (const put of puts) yield stem + put;
    if (/([bdgklmnprt])\1$/.test(stem)) yield stem.slice(0, -1); // running → run
  }
}

export function findWords(text, byText) {
  const found = new Set();
  for (const raw of text.toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? []) {
    if (SKIP.has(raw)) continue;
    for (const base of bases(raw)) {
      const word = byText.get(base);
      if (!word) continue;
      if (!SKIP.has(base)) found.add(word);
      break;
    }
  }
  return [...found];
}
