// 前置詞の「中心のイメージ」と、イメージの使い方。静的なページ /imagery/ の中身
// 図は 100x80 の中に描く。g は基準になる物 (場所・面・点)、d は動く物・見ている物
const DOT = (x, y) => `<circle class="d" cx="${x}" cy="${y}" r="8"/>`;
const ARROW = (x1, y, x2) => `<path class="d-line" d="M${x1} ${y}H${x2}M${x2 - 9} ${y - 8}L${x2} ${y}L${x2 - 9} ${y + 8}"/>`;

export const CORES = [
  { word: "in", core: "囲まれた中にいる", ex: "in the box, in July, in love", svg: `<rect class="g" x="22" y="14" width="56" height="52" rx="8"/>${DOT(50, 40)}` },
  { word: "on", core: "面にくっついている", ex: "on the wall, on Monday, on the phone", svg: `<path class="g" d="M14 54H86"/>${DOT(50, 42)}` },
  { word: "at", core: "1 点を指している", ex: "at the station, at six, look at me", svg: `<circle class="g" cx="50" cy="40" r="22"/><circle class="g" cx="50" cy="40" r="12"/>${DOT(50, 40)}` },
  { word: "to", core: "向かって、着く", ex: "go to school, talk to her", svg: `<path class="g" d="M82 16V64"/>${ARROW(16, 40, 76)}` },
  { word: "for", core: "そちらを向いている", ex: "a gift for you, leave for Tokyo", svg: `<path class="g" d="M86 16V64"/>${ARROW(16, 40, 56)}` },
  { word: "from", core: "出発点から離れる", ex: "from Japan, far from home", svg: `<path class="g" d="M18 16V64"/>${ARROW(26, 40, 82)}` },
  { word: "over", core: "上を越えて、おおう", ex: "over the fence, all over the world", svg: `<rect class="g" x="38" y="42" width="24" height="24" rx="4"/><path class="d-line" d="M14 56C26 10 74 10 86 56M76 50L86 56L90 45"/>` },
  { word: "through", core: "中を通り抜ける", ex: "through the tunnel, through the year", svg: `<path class="g" d="M30 22H70M30 58H70"/>${ARROW(10, 40, 90)}` },
];

export const IMAGE_USES = [
  {
    title: "前置詞は、訳語でなく図で",
    text: "in・on・at を「に・で」と訳して覚えると、使い分けられません。1 つの中心の図から意味が広がる、と教わった日本の大学生は、6 週間後の点が 69 点から 78 点に上がりました。辞書の説明で教わった人は、71 点のままでした。",
    source: "長と川瀬 (2012)。日本の大学生 133 人",
    url: "https://doi.org/10.20581/arele.23.0_153",
  },
  {
    title: "形は絵で、意味は由来で",
    text: "慣用句を絵と一緒に覚えた人は形を、由来を読んだ人は意味を、よく覚えていました。何を思い出したいかで、使うイメージを変えます。",
    source: "Vasiljevic (2015)。日本の大学生 36 人",
    url: "https://e-flt.nus.edu.sg/wp-content/uploads/2020/09/v12n12015/vasiljevic.pdf",
  },
  {
    title: "動作は、見るだけでもよい",
    text: "身ぶりを自分でやって覚えるのと、見て覚えるのとでは、効果に差が見つかりませんでした。まだ小さな研究のまとめです。人前で動きにくいときは、動きを思い浮かべるだけでも試せます。",
    source: "Oppici ほか (2023)。7 つの研究、309 人のまとめ。要旨で確認",
    url: "https://doi.org/10.3390/bs13110920",
  },
  {
    title: "使っている自分を、場面で思い描く",
    text: "英語を使う自分を思い描ける人ほど、努力する気持ちが強い傾向がありました (相関 0.61)。成績との結びつきは弱め (0.20) なので、思い描いたら、その場面の一言を 1 つ練習します。",
    source: "Al-Hoorie (2018)。32 の報告のまとめ。要旨で確認",
    url: "https://doi.org/10.14746/ssllt.2018.8.4.2",
  },
];
