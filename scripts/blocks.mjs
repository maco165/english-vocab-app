// 章の本文に ```名前 〜 ``` と書いた所に入る、図・答え・問題。中身は Markdown に書き、見た目は src/guide/chapter.css が持つ。
// 1 行が 1 つ。「 | 」で並べ、「 = 」の右に説明を書く。英語の語は「語（意味）」と書くと、意味が下に付く。※ で始まる行は、図の下の注になる
import { marked } from "marked";
import { key, stack, track } from "./charts.mjs";

const JAPANESE = /[ぁ-んァ-ヶ一-龠]/;
const bare = (html) => html.replace(/<[^>]*>/g, "");
const inline = (s) => marked.parseInline(s);
const cut = (s, by) => s.split(by).map((x) => x.trim());
const langOf = (text) => (JAPANESE.test(bare(text)) || !/[a-z]/i.test(bare(text)) ? "" : ' lang="en"');

// 語の札。「government（政府）」
function chip(text) {
  const [, word, note] = /^(.*?)(?:（([^（）]*)）)?$/.exec(text);
  return `<span class="chip"><b${langOf(word)}>${inline(word)}</b>${note ? `<small>${note}</small>` : ""}</span>`;
}

const ORIGIN = { 昔からの英語: "is-old", フランス語から: "is-french", ラテン語から: "is-latin" };
const ROLE = { だれが: "who", どうする: "do", 何を: "what" };
const role = (name) => `r-${ROLE[name] ?? "rest"}`;

// 並べかえ (動く図)。「席: だれが | どうする | 何を」があれば、役割は場所に付く。無ければ「だれが: 犬*が*」のように、札に付ける。
// 1 行が 1 つの並び。ボタンを押すと、同じ札が次の並びの場所へ動く。札の中の *が* は、役割の印。空の所は、まだ何も無い席
function move({ lines, info, id, fail }) {
  const rows = [];
  for (const line of lines) {
    if (line.startsWith("席:")) rows.at(-1).seats = cut(line.slice(2), "|");
    else if (!line.includes("|")) rows.push({ name: line.replace(/ \/ (\w+)$/, ""), lang: / \/ (\w+)$/.exec(line)?.[1], states: [] });
    else {
      const [tiles, say] = cut(line, " = ");
      if (!say || !rows.length) fail(`並べかえの「${line}」に、図の名前か、= の右の説明がありません`);
      rows.at(-1).states.push({ say, tiles: tiles.split("|").map((t) => /^(?:([^:<]+):)?(.*)$/.exec(t.trim()).slice(1).map((x) => x?.trim())) });
    }
  }
  const count = rows[0].states.length;
  const width = rows[0].states[0].tiles.length;
  if (count < 2 || count > 4) fail("並べかえの並びは、2〜4 つにします (chapter.css が 4 つまで)");
  if (rows.some((r) => r.states.length !== count || r.states.some((s) => s.tiles.length !== width))) fail("並べかえの、並びの数か札の数がそろっていません");

  const name = id();
  const steps = rows[0].states.map((_, k) => k + 1);
  const on = (list) => `s ${list.map((k) => `s${k}`).join(" ")}`;
  // 同じ中身が続く並びは、1 つにまとめる
  const swap = (tag, texts, make) => {
    const groups = new Map();
    texts.forEach((t, k) => t !== null && groups.set(t, [...(groups.get(t) ?? []), k + 1]));
    return [...groups].map(([t, list]) => (list.length === count ? make(t, "") : `<${tag} class="${on(list)}">${make(t, "")}</${tag}>`)).join("");
  };
  const text = (t) => inline(t.replace(/\*(.+?)\*/g, "<i>$1</i>"));

  const body = rows.map((r) => {
    // 前の並びに同じ札があれば、それが動いたもの。無ければ、同じ場所の札が言葉を変えたもの
    const plain = (t) => bare(t).replace(/\*/g, "").toLowerCase();
    const tiles = [];
    r.states.forEach((s, k) => {
      const left = new Set(tiles);
      const here = s.tiles.map(([as, t], p) => ({ as, t, p })).filter((x) => x.t);
      const find = (x) => [...left].find((o) => k > 0 && o.at[k - 1] && plain(o.at[k - 1].t) === plain(x.t));
      const placed = here.map((x) => [x, find(x)]);
      placed.forEach(([, o]) => left.delete(o));
      for (const [x, known] of placed) {
        const o = known ?? [...left].find((y) => k > 0 && y.at[k - 1]?.p === x.p);
        left.delete(o);
        if (o) o.at[k] = x;
        else tiles.push({ at: Object.assign(Array(count).fill(null), { [k]: x }) });
      }
    });
    const lang = r.lang ? ` lang="${r.lang}"` : null;
    // 札は動いても HTML の順番は変わらないので、読み上げには、いまの並びの文を別に書く
    const read = (s) => {
      const words = s.tiles.map(([, t]) => bare(t).replace(/\*/g, "")).filter(Boolean);
      const ja = JAPANESE.test(words.join(""));
      return `<span class="move-read"${lang ?? (ja ? "" : ' lang="en"')}>${words.join(ja ? "" : " ")}${ja ? "。" : ". "}</span>`;
    };
    return `<div class="move-row"><p class="move-name">${inline(r.name)}</p>
${r.seats ? `<p class="move-seats" aria-hidden="true">${r.seats.map((s) => `<span class="${role(s)}">${s}</span>`).join("")}</p>` : ""}<p class="move-tiles${r.seats ? " has-seats" : ""}" aria-hidden="true">${tiles.map((o) => {
      const near = o.at.find(Boolean); // まだ無い札は、出てくる場所で待つ
      const vars = o.at.map((x, k) => `--p${k + 1}:${(x ?? near).p}${x ? "" : `;--o${k + 1}:0`}`).join(";");
      return `<b class="${near.as ? role(near.as) : "r-tile"}" style="${vars}">${near.as ? `<small>${near.as}</small>` : ""}<span class="move-word">${swap("span", o.at.map((x) => x?.t ?? null), (t) => `<span${lang ?? langOf(t)}>${text(t)}</span>`)}</span></b>`;
    }).join(" ")}</p>
<p class="move-say" aria-live="polite">${swap("span", r.states.map((s) => `${read(s)}${inline(s.say)}`), (t) => t)}</p></div>`;
  }).join("\n");
  const label = (k) => (k === count ? (count > 2 ? "最初から" : "もどす") : info || (count > 2 ? "次へ" : "並べかえる"));
  return `<div class="figure move" style="--n:${width}">
${steps.map((k) => `<input type="radio" name="${name}" id="${name}-${k}" aria-label="${k === 1 ? "はじめの並び" : `並び ${k}`}"${k === 1 ? " checked" : ""}>`).join("")}
${body}
<p class="move-go">${steps.map((k) => `<label class="${on([k])}" for="${name}-${(k % count) + 1}">${label(k)}</label>`).join("")}</p>`;
}

// 組。1 行目は左右の見出し。「help | 助け | aid」
function duo({ lines, fail }) {
  const [head, ...rows] = lines.map((l) => cut(l, " | "));
  if (head.length !== 2 || rows.some((r) => r.length !== 3)) fail("組は、1 行目に左右の見出し、2 行目から「左 | 意味 | 右」で書きます");
  const [a, b] = head.map((h) => /^(.*?)(?:（(.*)）)?$/.exec(h).slice(1));
  const side = (word, [origin]) => `<b class="${ORIGIN[origin] ?? ""}"${langOf(word)}>${inline(word)}</b>`;
  const top = ([name, note]) => `<b class="${ORIGIN[name] ?? ""}">${name}${note ? `<small>${note}</small>` : ""}</b>`;
  return `<div class="figure duo"><p class="duo-head">${top(a)}${top(b)}</p>
<ul>${rows.map(([l, ja, r]) => `<li>${side(l, a)}<span>${inline(ja)}</span>${side(r, b)}</li>`).join("")}</ul>`;
}

// 札。「政治 = government（政府） | [[authority]]」
const groups = ({ lines }) => `<div class="figure groups"><dl>${lines.map((l) => cut(l, " = ")).map(([name, words]) => `<dt>${inline(name)}</dt><dd>${cut(words, " | ").map(chip).join("")}</dd>`).join("")}</dl>`;

// 段。上ほど新しく重なった言葉。「ラテン語から = interrogate | 硬い」
const layers = ({ lines }) => `<div class="figure layers">${lines.map((l) => cut(l, " = ")).map(([name, rest]) => {
  const [word, note] = cut(rest, " | ");
  return `<div class="${ORIGIN[name] ?? ""}"><b>${inline(name)}</b><span><strong${langOf(word)}>${inline(word)}</strong><br>${inline(note)}</span></div>`;
}).join("")}`;

// 流れ。「 → 」で進み、「 | 」で並べる。左に名前を付けるなら「beef = 牛と牛肉 → 牛肉だけ」
const flow = ({ lines }) => `<div class="figure flow">${lines.map((l) => {
  const [chain, name] = cut(l, " = ").reverse();
  return `<p>${name ? `<strong${langOf(name)}>${inline(name)}</strong>` : ""}${cut(chain, " → ").map((step) => cut(step, " | ").map(chip)).map((chips) => `<span class="flow-step${chips.length > 5 ? " is-many" : ""}">${chips.join("")}</span>`).join('<i aria-label="から">→</i>')}</p>`;
}).join("")}`;

// 年表。```年表 1000-1600。「1066 = ノルマン征服」「1300-1350 = いちばん多く入った」
function years({ lines, info, fail }) {
  const [min, max] = info.split("-").map(Number);
  if (!(min < max)) fail("年表は、```年表 1000-1600 のように、はじめと終わりの年を書きます");
  const rows = lines.map((l) => cut(l, " = ")).map(([when, name]) => {
    const [from, to] = when.split("-").map(Number);
    if (!(from >= min && (to ?? from) <= max)) fail(`年表の「${when}」が、${info} の外です`);
    return { name: inline(name), text: to ? `${from}〜${to} 年` : `${from} 年`, ...(to ? { from, to } : { at: from }) };
  });
  const step = max - min > 700 ? 500 : 100;
  const ticks = Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => [min + i * step, `${min + i * step}`]);
  return `<div class="figure">${track({ rows, min, max, ticks })}`;
}

// 割合。```割合 全体の名前。「今も使う | 約 4 分の 3 | 75」。色は上から順に付き、2 つ目からは灰色と青
const share = ({ lines, info }) => {
  const rows = lines.map((l) => cut(l, " | "));
  const colors = ["c1", "c-none", "c3"];
  return `<div class="figure">${key(rows.map(([name, text], i) => [colors[i], `${name} ${text}`]))}${stack([{ name: inline(info), text: "", values: rows.map((r) => Number(r[2])) }], colors)}`;
};

// 答え。最初の疑問に、ひとことで答える
const answer = ({ lines }) => `<div class="answer"><p class="answer-tag">答え</p>${marked.parse(lines.join("\n\n"))}</div>`;

// 問題。1 行目が問い。「○ 答え = 説明」「× ちがう答え = 説明」。選ぶと、その場で説明が出る
function quiz({ lines, id, fail }) {
  const [ask, ...choices] = lines;
  if (choices.filter((c) => c.startsWith("○ ")).length !== 1 || choices.length < 2 || choices.some((c) => !/^[○×] .+ = .+/.test(c))) {
    fail(`問題「${ask}」は、「○ 答え = 説明」を 1 つと「× ちがう答え = 説明」を 1 つ以上書きます`);
  }
  const name = id();
  return `<fieldset class="quiz"><legend>${inline(ask)}</legend>${choices.map((c, i) => {
    const [text, why] = cut(c.slice(2), " = ");
    const right = c[0] === "○";
    return `<div class="${right ? "is-right" : "is-wrong"}"><input type="radio" name="${name}" id="${name}-${i + 1}"><label for="${name}-${i + 1}">${inline(text)}</label><div role="status"><p><b>${right ? "○ そのとおりです。" : "× ちがいます。"}</b>${inline(why)}</p></div></div>`;
  }).join("")}</fieldset>`;
}

const BLOCKS = { 並べかえ: move, 組: duo, 札: groups, 段: layers, 流れ: flow, 年表: years, 割合: share };
const WHOLE = { 答え: answer, 問題: quiz }; // 枠を自分で閉じるもの。注は付かない

export function block(name, info, text, { id, fail }) {
  const all = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const [lines, notes] = [all.filter((l) => !l.startsWith("※")), all.filter((l) => l.startsWith("※"))];
  if (WHOLE[name]) return WHOLE[name]({ lines, info, id, fail });
  if (!BLOCKS[name]) fail(`「${name}」という図はありません`);
  return `${BLOCKS[name]({ lines, info, id, fail })}${notes.map((n) => `<p class="figure-note">${inline(n.slice(1).trim())}</p>`).join("")}</div>`;
}
