// 意味の地図の分野。上から順に並べる。鍵は data/word_groups.csv の field
export const AREAS = [
  { title: "人と体", fields: { people: "人・つきあい", character: "性格・人の様子", body: "体・健康", feeling: "気持ち" } },
  { title: "頭と言葉", fields: { think: "考える・知る", say: "話す・伝える", sense: "見る・聞く・感じる" } },
  { title: "動き", fields: { move: "動く・行く", hand: "手でする・使う・作る", change: "変わる・始まる・終わる", relate: "助ける・決める・かかわる" } },
  { title: "くらし", fields: { food: "食べる・飲む", home: "着る・家・道具", town: "町・乗り物・旅", play: "遊び・文化・スポーツ" } },
  { title: "社会", fields: { work: "仕事・会社", money: "お金・買い物", nation: "国・法律・争い", school: "学校・研究", tech: "技術・科学" } },
  { title: "世界", fields: { nature: "自然・生き物", place: "場所・形・向き", time: "時間・順番", amount: "数・量・程度", quality: "物や事の様子" } },
  { title: "文を作る", fields: { link: "つなぐ・そえる" } },
];
export const FIELDS = Object.assign({}, ...AREAS.map((a) => a.fields));
