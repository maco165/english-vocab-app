// ガイドの本文に {図 名前} と書いた所に入る図。値は、その章の本文か表にあるものだけを使う
import { bars, key, stack, track } from "./charts.mjs";

const GRADES = ["年長", "小1", "小2", "小3", "小4", "小5", "小6", "中1", "中2", "中3"];

// 学年の濃淡 (charts.css の g1〜g4)
export const gradeStep = (g) => (g === "中学" ? 4 : [3, 5, 7, 10].findIndex((end) => GRADES.indexOf(g) < end) + 1);

const cells = (body, first) => body.split("\n").find((l) => l.startsWith(`| ${first} |`))?.split("|").slice(1, -1).map((x) => x.trim());

// 学年の表 (先頭の列が「文法」) の 1 行を、目盛りの上に並べる
function grades(body, name) {
  const [countries, row] = [cells(body, "文法"), cells(body, name)];
  const rows = countries.slice(1).map((country, i) =>
    row[i + 1] === "中学"
      ? { name: country, text: "中学のどこか", from: GRADES.indexOf("中1"), to: GRADES.indexOf("中3") }
      : { name: country, text: row[i + 1], at: GRADES.indexOf(row[i + 1]) });
  return track({ rows: rows.sort((a, b) => (a.at ?? a.to) - (b.at ?? b.to)), min: -0.4, max: GRADES.length - 0.6, ticks: GRADES.map((g, i) => [i, g]) });
}

// 先頭の列の題が head の表の行。同じ国の行がほかの表にもあるので、その表の中だけを読む
function table(body, head) {
  const lines = body.split("\n");
  const rows = lines.slice(lines.findIndex((l) => l.startsWith(`| ${head} |`)) + 2);
  return rows.slice(0, rows.findIndex((l) => !l.startsWith("|"))).map((l) => l.split("|").slice(1, -1).map((x) => x.trim()));
}

// 授業の時間の表の 1 列を、長い順の棒にする。「301 時間」のように、時間だけを書いた行が入る
const classHours = (column) => (body) => bars(table(body, "英語の授業")
  .map((row) => ({ name: row[0], text: row[column], value: Number(/^([\d.]+) 時間$/.exec(row[column])?.[1]) }))
  .filter((r) => r.value)
  .sort((a, b) => b.value - a.value)
  .map((r) => ({ ...r, cls: { 日本: "c2", "国語（参考）": "is-weak" }[r.name] ?? "c1" })));

// 時代の表の年代を、長さに直す
function ages(body, now) {
  const list = [...body.matchAll(/^\| (\S+) \| (\d+)(?: 年)?〜(\d+|現在)/gm)].map(([, name, from, to]) => ({ name, from: Number(from), to: Number(to) || now }));
  const classes = ["c-none", "c3", "c2", "c1"];
  return key(list.map((a, i) => [classes[i], `${a.name}（約 ${Math.round((a.to - a.from) / 10) * 10} 年）`]))
    + stack([{ name: `${list[0].from} 年`, text: "いま", values: list.map((a) => a.to - a.from) }], classes);
}

const verbs = () => key([["c-none", "語そのものが消えた"], ["c3", "<em>-ed</em> に乗り換えた"], ["c1", "今も母音で変化する"]])
  + stack([{ name: "古英語の約 300 語", text: "約 150 ・ 約 80 ・ 約 70", values: [150, 80, 70] }], ["c-none", "c3", "c1"]);

// 大母音推移。上ほど、舌が高い位置にある
function vowels() {
  const [front, back, mid] = [96, 264, 180];
  const node = (x, y, word, kana, cls) => `<g class="${cls}"><rect x="${x - 44}" y="${y - 24}" width="88" height="48" rx="14"/><text x="${x}" y="${y - 3}" class="en">${word}</text><text x="${x}" y="${y + 15}">${kana}</text></g>`;
  const arrow = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const wing = (d) => `${(x2 - 9 * Math.cos(a + d)).toFixed(1)} ${(y2 - 9 * Math.sin(a + d)).toFixed(1)}`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}M${wing(0.5)}L${x2} ${y2}L${wing(-0.5)}"/>`;
  };
  return `<svg class="vowels" viewBox="0 0 360 330" role="img" aria-label="大母音推移。name の母音は meet の位置の近くへ、meet は bite のあった高い位置へ、boot は out のあった高い位置へ上がり、bite と out は二重母音になった">
<text x="8" y="16" class="side">舌が高い</text><text x="8" y="322" class="side">舌が低い</text>
${node(front, 60, "bite", "ビート", "c1")}${node(back, 60, "out", "ウート", "c1")}
${node(front, 170, "meet", "メート", "c1")}${node(back, 170, "boot", "ボート", "c1")}
${node(front, 280, "name", "ナーム", "c1")}
<g class="shift">${arrow(front, 254, front, 198)}${arrow(front, 144, front, 88)}${arrow(back, 144, back, 88)}${arrow(front + 46, 62, mid - 6, 100)}${arrow(back - 46, 62, mid + 6, 100)}</g>
<text x="${front - 12}" y="231" class="now end">ネイム</text><text x="${front - 12}" y="121" class="now end">ミート</text><text x="${back + 12}" y="121" class="now">ブート</text>
<text x="${mid}" y="120" class="now mid">バイト</text><text x="${mid}" y="138" class="now mid">アウト</text>
</svg>`;
}

// 「英語の歴史」と同じ地図の絵に、その章の道だけを描く。座標は絵 (600 × 560) のもので、view の所だけを大きく見せる
const map = ({ view: [x, y, w, h], alt, marks, labels }) => () => `<div class="map is-close"><svg viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${alt}"><image href="../../maps/europe.svg" width="600" height="560"/>
${marks}</svg>
${labels.map(([cls, lx, ly, text]) => `<div class="map-label ${cls}" style="left:${Math.round(((lx - x) / w) * 100)}%;top:${Math.round(((ly - y) / h) * 100)}%">${text}</div>`).join("\n")}</div>`;
const arrow = (cls, d, width, dash = "") => `<path class="${cls}" d="${d}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
const dot = (cls, x, y, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" stroke="#FFFFFF" stroke-width="2"/>`;

export const FIGURES = {
  // 起点はカーンのあたり、矢印の先はヘイスティングズのあたり
  "地図 ノルマンディー": map({
    view: [40, 50, 270, 250],
    alt: "地図。今のフランス北部のノルマンディーから、海を渡ってブリテン島の南の海岸へ、矢印が伸びている",
    marks: arrow("map-french", "M176 268Q170 250 184 234M172 236L185 233L186 246", 4.5) + dot("map-french", 176, 268, 5.5),
    labels: [["is-dark", 206, 66, "ブリテン島"], ["is-french", 188, 256, "ノルマンディー<br><span>1066 年</span>"]],
  }),
  "地図 昔からの英語": map({
    view: [60, 50, 340, 240],
    alt: "地図。今のドイツ北部とデンマーク南部のあたりから、北海を渡ってブリテン島へ、矢印が伸びている",
    marks: arrow("map-old", "M322 148Q262 122 210 172M213 158L210 172L225 171", 5.5) + dot("map-old", 322, 148, 6.5),
    labels: [["is-dark", 216, 64, "ブリテン島"], ["is-old", 250, 164, "今のドイツ北部と<br>デンマーク南部"]],
  }),
  "地図 ラテン語": map({
    view: [60, 40, 520, 510],
    alt: "地図。ローマとギリシャから、本を通してブリテン島へ、点線の矢印が伸びている",
    marks: arrow("map-latin", "M368 425Q318 300 214 208M538 502Q420 290 218 206", 5, "1 11") + arrow("map-latin", "M218 224L213 206L231 207", 5) + dot("map-latin", 368, 425, 8) + dot("map-latin", 538, 502, 8),
    labels: [["is-dark", 206, 66, "ブリテン島"], ["is-latin", 232, 440, "ラテン語"], ["is-latin", 430, 440, "ギリシャ語"]],
  }),
  "受け身を習う学年": (body) => grades(body, "受け身"),
  "小学 4 年の授業の時間": classHours(1),
  "15 歳の授業の時間": classHours(2),
  四つの時代: (body, updated) => ages(body, Number(updated.slice(0, 4))),
  強変化動詞のゆくえ: verbs,
  母音の動き: vowels,
};
