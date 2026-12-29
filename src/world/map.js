// 世界のことば地図 (/world-map/) の、地図と操作。文と欄の中身は text.js、国の形は shapes.js
import { build, HEIGHT, toX, toY } from "./shapes.js";
import { COLORED, colorOf, countryPanel, englishOf, esc, keysOf, match, speaks, stepOf, tagOf } from "./text.js";

const $ = (id) => document.getElementById(id);
const canvas = $("map");
const g = canvas.getContext("2d");
const probe = document.createElement("canvas").getContext("2d"); // 押した所が国の中かを調べるだけで、描かない
const still = matchMedia("(prefers-reduced-motion: reduce)");
// 欄を左に置く大きさ。world.css と同じ条件にする
const beside = matchMedia("(min-width: 1080px) and (min-aspect-ratio: 1/1), (min-width: 740px) and (max-height: 500px)");
const PANEL = 404; // 左に置いた欄が、地図をふさぐ幅
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

let data;
let cells;
let countries; // 形のある国。形と、いまの色を足してある
let labelled; // 名札を置く順
let unnamed; // 国の記号が無い所の形

let mode = "lang"; // 地図の色: lang (おもな言語) か en (英語の普及率)
let focus = null; // 強調している言語
let pick = null; // 選んでいる国
let sheet = "low"; // 欄の高さ: low か high

const mainLanguage = (c) => data.languages[c.main] ?? "";

/* ---------- 色 ---------- */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (color) => `rgb(${color.map(Math.round)})`;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const color = {}; // world.css の色
let pattern = null; // 「資料なし」の斜線
let fade = 1; // 色を切り替えている途中の割合
let fadeFrom = 0;

function readColors() {
  const style = getComputedStyle(document.documentElement);
  const names = ["sea", "sea-line", "sea-text", "coast", "land", "edge", "halo", "text", "text-sub", "bg", "none", "hatch", "r0", "r1", "r2", "r3", "r4", ...COLORED];
  for (const name of names) color[name] = style.getPropertyValue(`--${name}`).trim();
}

function hatching() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 8 * dpr;
  const t = tile.getContext("2d");
  t.scale(dpr, dpr);
  t.strokeStyle = color.hatch;
  t.lineWidth = 1.6;
  t.beginPath();
  for (const x of [-8, 0, 8]) {
    t.moveTo(x - 2, 10);
    t.lineTo(x + 10, -2);
  }
  t.stroke();
  return g.createPattern(tile, "repeat");
}

// 国の色。c.now がいまの色、c.blank が斜線の濃さ
function paint(soft = true) {
  const land = rgb(color.land);
  for (const c of countries) {
    let to = land;
    let blank = 0;
    if (mode === "en") {
      const { percent } = c.english;
      if (percent === null) blank = 1;
      else to = rgb(color[`r${stepOf(percent)}`]);
    } else if (focus) {
      const strong = rgb(color[colorOf(focus)]);
      if (c.main === focus) to = strong;
      else if (speaks(c, focus)) to = mix(land, strong, 0.38);
    } else if (COLORED.includes(c.main)) {
      to = rgb(color[c.main]);
    }
    Object.assign(c, { from: c.now ?? to, to, blankFrom: c.blank ?? blank, blankTo: blank });
  }
  fade = soft && !still.matches ? 0 : 1;
  fadeFrom = performance.now();
  if (fade === 1) for (const c of countries) Object.assign(c, { now: c.to, blank: c.blankTo });
  ask();
}

/* ---------- 見える範囲 ---------- */
let W = 0;
let H = 0;
let dpr = 1;
let inset = { top: 0, bottom: 0, left: 0 }; // ボタンと欄がふさぐ幅
const view = { k: 1, x: 500, y: 200 }; // k は 1 あたりの px。x と y は、空いている所の真ん中に来る点
const MAX = 26;
let fly = null; // 決めた所へ動いている途中
let glide = null; // 指を離したあとの滑り
let waiting = false;

const centerX = () => (inset.left + W) / 2;
const centerY = () => (inset.top + H - inset.bottom) / 2;
const roomX = () => W - inset.left;
const roomY = () => H - inset.top - inset.bottom;
const minimum = () => Math.min((W - (beside.matches ? PANEL : 0)) / 1000, roomY() / HEIGHT) * 0.985;

function ask() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(draw);
}

// 縮めすぎと、上下のはみ出しを止める
function keepIn(v) {
  v.k = clamp(v.k, minimum(), MAX);
  const half = roomY() / 2 / v.k;
  const spare = 46 / v.k;
  v.y = HEIGHT <= half * 2 ? HEIGHT / 2 : clamp(v.y, half - spare, HEIGHT - half + spare);
  return v;
}

function go(to, ms = 650) {
  glide = null;
  keepIn(to);
  to.x = view.x + ((((to.x - view.x) % 1000) + 1500) % 1000) - 500; // 近いほうへ回る
  if (still.matches) {
    Object.assign(view, to);
    fly = null;
  } else {
    fly = { from: { ...view }, to, start: performance.now(), ms };
  }
  ask();
}

function zoomAt(times, px, py) {
  const k = clamp(view.k * times, minimum(), MAX);
  view.x += (px - centerX()) * (1 / view.k - 1 / k);
  view.y += (py - centerY()) * (1 / view.k - 1 / k);
  view.k = k;
  keepIn(view);
  ask();
}
const step = (times) => {
  const v = fly ? fly.to : view;
  go({ k: v.k * times, x: v.x, y: v.y }, 320);
};

// 開いたときの見え方。欄が左の広い画面は世界全体 (右の端が東経 181 度で、左下の欄は南太平洋に重なる)、スマホは日本のあたりから
const besideK = () => Math.min(((W - PANEL) / 262) * 0.36, (H - 84) / HEIGHT);
function home() {
  if (beside.matches) return { k: besideK(), x: toX(181) - W / 2 / besideK(), y: HEIGHT / 2 };
  const k = Math.max((roomY() / HEIGHT) * 1.02, minimum());
  return { k, x: toX(W / k > 880 ? 150 : 112), y: HEIGHT * 0.47 };
}
const whole = () => (beside.matches ? home() : { k: minimum(), x: toX(150), y: HEIGHT / 2 });

let solid = []; // 名札を置かない所 (ボタンと欄)
function measureSolid() {
  solid = [...document.querySelectorAll(".pill, .seg, .zoom, .legend, .chip, .panel, .hint:not(.off)")]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width)
    .map((r) => [r.left - 3, r.top - 3, r.right + 3, r.bottom + 3]);
}

function layout() {
  const left = beside.matches;
  const [oldX, oldY, had] = [centerX(), centerY(), W];
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  document.body.classList.toggle("picked", Boolean(pick));
  document.body.classList.toggle("tall", !left && sheet === "high");

  const content = $("in").offsetHeight;
  let low;
  let height;
  if (left) {
    low = Math.min(clamp(H / 2 - 61 - (toY(7) - HEIGHT / 2) * besideK(), 300, 480), H - 94);
    height = pick || sheet === "high" ? Math.min(content + (pick ? 38 : 52), H - 94) : low;
  } else {
    low = pick ? Math.min(410, H * 0.585) : Math.min(242, H * 0.4);
    height = sheet === "high" ? clamp(content + 42, low, H * 0.84) : low;
  }
  document.documentElement.style.setProperty("--sheet", `${Math.round(height)}px`);
  $("grab").setAttribute("aria-expanded", sheet === "high");
  $("grab").setAttribute("aria-label", sheet === "high" ? "一覧を縮める" : "一覧を広げる");

  inset = left ? { top: 70, bottom: 0, left: pick ? PANEL : 0 } : { top: 62, bottom: low, left: 0 };
  if (had) {
    // 空いている所の真ん中が変わっても、地図は動かさない
    view.x += (centerX() - oldX) / view.k;
    view.y += (centerY() - oldY) / view.k;
  }
  pattern = null;
  measureSolid();
}

/* ---------- 地図を描く ---------- */
const FONT = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
const text = (weight, size) => `${weight} ${size}px ${FONT}`;
const number = (size) => `800 ${size}px Nunito, ${FONT}`;
const widths = new Map();
function widthOf(string, font) {
  const key = font + string;
  if (!widths.has(key)) {
    g.font = font;
    widths.set(key, g.measureText(string).width);
  }
  return widths.get(key);
}
// 地図の点が、画面のどこに来るか。turn は、横に何周目か
const at = (x, y, turn = 0) => [(x + turn * 1000 - view.x) * view.k + centerX(), (y - view.y) * view.k + centerY()];

const dim = (c) => focus && c !== pick && c.main !== focus && !speaks(c, focus);
// 小さくて押せない国は、丸い印にする。引いているときは、人口の多い国だけ
const isDot = (c) => {
  const { x0, x1, y0, y1 } = c.shape.main;
  if (dim(c) || Math.max(x1 - x0, y1 - y0) * view.k >= clamp(view.k * 10, 4, 9)) return false;
  return c === pick || view.k > 6 || c.population > 3e5 / view.k ** 2;
};

function move(now) {
  if (fly) {
    const t = clamp((now - fly.start) / fly.ms, 0, 1);
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    view.k = fly.from.k * (fly.to.k / fly.from.k) ** e;
    view.x = fly.from.x + (fly.to.x - fly.from.x) * e;
    view.y = fly.from.y + (fly.to.y - fly.from.y) * e;
    if (t < 1) ask();
    else fly = null;
  }
  if (glide) {
    const ms = Math.min(40, now - glide.last);
    glide.last = now;
    view.x -= (glide.x * ms) / view.k;
    view.y -= (glide.y * ms) / view.k;
    glide.x *= Math.exp(-ms / 220);
    glide.y *= Math.exp(-ms / 220);
    keepIn(view);
    if (Math.hypot(glide.x, glide.y) > 0.02) ask();
    else glide = null;
  }
  if (fade < 1) {
    fade = clamp((now - fadeFrom) / 320, 0, 1);
    for (const c of countries) {
      c.now = mix(c.from, c.to, fade);
      c.blank = c.blankFrom + (c.blankTo - c.blankFrom) * fade;
    }
    if (fade < 1) ask();
  }
}

function drawSea(first, last) {
  g.fillStyle = color.sea;
  g.fillRect(0, 0, W, H);
  // 緯度と経度の線 (30 度ごと)
  g.strokeStyle = color["sea-line"];
  g.lineWidth = 1;
  g.beginPath();
  for (const lat of [60, 30, 0, -30]) {
    const y = Math.round(at(0, toY(lat))[1]) + 0.5;
    g.moveTo(0, y);
    g.lineTo(W, y);
  }
  for (let turn = first; turn <= last; turn++) {
    for (let lon = -180; lon < 180; lon += 30) {
      const x = Math.round(at(toX(lon), 0, turn)[0]) + 0.5;
      g.moveTo(x, 0);
      g.lineTo(x, H);
    }
  }
  g.stroke();
}

// 世界を 1 周ぶん描き、見えている国を返す
function drawWorld(turn) {
  const [ox, oy] = at(0, 0, turn);
  const { k } = view;
  g.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr);
  g.lineJoin = g.lineCap = "round";
  const visible = (b) => b.x1 * k + ox > -8 && b.x0 * k + ox < W + 8 && b.y1 * k + oy > -8 && b.y0 * k + oy < H + 8;
  const level = k * dpr > 2.6 ? 1 : 0; // 引いているときは、間引いた線
  const near = cells.filter(visible);
  const blank = (c, strength) => {
    pattern.setTransform(new DOMMatrix().scale(1 / k / dpr));
    g.globalAlpha = strength;
    g.fillStyle = pattern;
    g.fill(c.shape.path[level], "evenodd");
    g.globalAlpha = 1;
  };

  g.strokeStyle = color.coast;
  g.lineWidth = 5 / k;
  for (const cell of near) g.stroke(cell.coast[level]);
  g.fillStyle = color.land;
  for (const shape of unnamed) if (visible(shape.full)) g.fill(shape.path[level], "evenodd");

  const seen = countries.filter((c) => visible(c.shape.full));
  for (const c of seen) {
    g.fillStyle = g.strokeStyle = css(c.now);
    g.fill(c.shape.path[level], "evenodd");
    if (c.id === "RU" || c.id === "FJ") {
      // 東経 180 度をまたぐ国は、切れ目を同じ色でふさぐ
      g.lineWidth = 1 / k;
      g.stroke(c.shape.path[level]);
    }
    if (c.blank > 0.01) blank(c, c.blank);
  }
  g.strokeStyle = color.edge;
  g.lineWidth = clamp(0.55 + k * 0.12, 0.6, 1.4) / k;
  for (const cell of near) g.stroke(cell.line[level]);

  if (pick && visible(pick.shape.full)) {
    for (const [stroke, width] of [[color.edge, 6], [color.text, 2.6]]) {
      g.strokeStyle = stroke;
      g.lineWidth = width / k;
      g.stroke(pick.shape.edge[level]);
    }
    g.fillStyle = css(pick.now);
    g.fill(pick.shape.path[level], "evenodd");
    if (pick.blank > 0.01) blank(pick, pick.blank);
  }
  return seen.map((c) => [c, turn]);
}

function draw(now) {
  waiting = false;
  move(now);
  pattern ??= hatching();
  const first = Math.floor((view.x - centerX() / view.k) / 1000);
  const last = Math.floor((view.x + (W - centerX()) / view.k) / 1000);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSea(first, last);
  const seen = [];
  for (let turn = first; turn <= last; turn++) seen.push(...drawWorld(turn));

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [c, turn] of seen) {
    if (!isDot(c)) continue;
    const [x, y] = at(c.x, c.y, turn);
    const none = c.blankTo === 1;
    g.beginPath();
    g.arc(x, y, c === pick ? 7 : none ? 3 : 4.2, 0, 7);
    g.fillStyle = css(c.now);
    g.fill();
    g.lineWidth = c === pick ? 2.6 : 1.4;
    g.strokeStyle = c === pick ? color.text : none ? color.none : color["sea-text"];
    g.stroke();
  }
  drawLabels(seen, first, last);
}

/* ---------- 名札 ---------- */
const luminance = (c) => {
  const [r, gr, b] = c.map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
};
// 名札の [文字, ふち] の色。国の塗りの中に収まるときは、塗りの濃さで文字を白か黒にする
function inkOn(c, inside) {
  const dark = luminance(rgb(color.bg)) < 0.2;
  const l = luminance(c.now);
  if (!inside || c.blankTo || (dark ? l < 0.42 : l > 0.17)) return [color.text, color.halo];
  return dark ? ["#2A1710", "rgba(255, 214, 196, .5)"] : ["#FFFFFF", "rgba(90, 30, 10, .45)"];
}
function put(string, x, y, font, fill, halo = color.halo) {
  g.font = font;
  g.lineWidth = 3.6;
  g.lineJoin = "round";
  g.strokeStyle = halo;
  g.strokeText(string, x, y);
  g.fillStyle = fill;
  g.fillText(string, x, y);
}
const labelOf = (c) => {
  if (mode === "en") return c.english.percent === null ? "" : tagOf(c, "en");
  return focus && c.main !== focus ? tagOf(c, focus) : mainLanguage(c);
};

let tags = []; // 描いた名札の四角と国。名札を押したら、その国にする
const SEAS = [["太平洋", -148, 30], ["大西洋", -38, 27], ["インド洋", 80, -24], ["太平洋", 170, 22]];

function drawLabels(seen, first, last) {
  const used = [...solid];
  tags = [];
  // 画面の中で、ボタンや、ほかの名札と重ならないときだけ置く
  const take = (x0, y0, x1, y1, c) => {
    if (x0 <= 1 || x1 >= W - 1 || used.some((u) => x0 <= u[2] && x1 >= u[0] && y0 <= u[3] && y1 >= u[1])) return false;
    used.push([x0, y0, x1, y1]);
    if (c) tags.push([x0, y0, x1, y1, c]);
    return true;
  };

  const pin = pick && pinFor(seen);
  if (pin) {
    const box = [pin.x - pin.width / 2 - 4, pin.y - pin.height / 2 - 4, pin.x + pin.width / 2 + 4, pin.foot + 4];
    used.push(box);
    tags.push([...box, pick]);
  }

  const turns = new Map(); // 国 → 見えている周
  for (const [c, turn] of seen) turns.set(c, [...(turns.get(c) ?? []), turn]);
  for (const c of labelled) {
    if (c === pick || dim(c)) continue;
    for (const turn of turns.get(c) ?? []) {
      const [x, y] = at(c.x, c.y, turn);
      if (x < -30 || x > W + 30 || y < 0 || y > H) continue;
      drawLabel(c, x, y, take);
    }
  }

  const seas = [];
  if (view.k >= 0.55 && view.k <= 5) {
    for (let turn = first; turn <= last; turn++) {
      for (const [name, lon, lat] of SEAS) {
        const [x, y] = at(toX(lon), toY(lat), turn);
        const half = (name.length * 21) / 2 + 4;
        if (seas.some((s) => s[0] === name && Math.abs(s[1] - x) < 420) || !take(x - half, y - 11, x + half, y + 11)) continue;
        seas.push([name, x]);
        g.fillStyle = color["sea-text"];
        g.font = text(500, 14);
        [...name].forEach((char, i) => g.fillText(char, x + (i - (name.length - 1) / 2) * 21, y));
      }
    }
  }
  if (pin) drawPin(pin);
}

function drawLabel(c, x, y, take) {
  const { x0, x1, y0, y1 } = c.shape.main;
  const width = (x1 - x0) * view.k;
  const height = (y1 - y0) * view.k;
  const dot = isDot(c);
  const main = labelOf(c);
  if (mode === "en" && !main && width < 70) return;
  const percent = main.endsWith("%");
  const size = Math.round(clamp(12.5 + width / 60, 13, mode === "en" ? 21 : 18));
  const font = percent ? number(size + 1) : text(700, size);
  const mainWidth = main ? widthOf(main, font) : 0;

  // 小さい国は、寄ったときだけ、横に国名を出す
  if (dot || (mainWidth > width * 1.32 && view.k > 4.5)) {
    if (view.k < 4.5) return;
    const label = mode === "en" && main ? `${c.name} ${main}` : c.name;
    const w = widthOf(label, text(700, 13));
    const left = x + (dot ? 9 : -w / 2);
    if (!take(left - 3, y - 9, left + w + 3, y + 9, c)) return;
    g.textAlign = "left";
    put(label, left, y, text(700, 13), color.text);
    g.textAlign = "center";
    return;
  }
  const nameWidth = widthOf(c.name, text(500, 13));
  if (!main) {
    if (nameWidth < width && take(x - nameWidth / 2 - 3, y - 9, x + nameWidth / 2 + 3, y + 9, c)) put(c.name, x, y, text(500, 13), color["text-sub"]);
    return;
  }
  if (mainWidth > width * 1.32) return;
  const both = width > Math.max(nameWidth * 1.15, 84) && height > 46; // 国名も入る大きさ
  const half = Math.max(mainWidth, both ? nameWidth : 0) / 2 + 3;
  if (!take(x - half, y - (both ? size * 0.5 + 15 : size * 0.62), x + half, y + size * 0.7, c)) return;
  const [fill, halo] = inkOn(c, width > half * 2.6);
  if (both) put(c.name, x, y - size * 0.5 - 7, text(500, 13), fill === color.text ? color["text-sub"] : fill, halo);
  put(main, x, y + (both ? 2 : 0), font, fill, halo);
}

// 選んだ国の、吹き出しの名札。1 行に入らない国名は、2 行にする
function pinFor(seen) {
  const font = text(700, 15);
  const [low, high] = [inset.left + 8, W - (beside.matches ? 8 : 62)];
  const lines = widthOf(pick.name, font) + 26 > high - low ? pick.name.match(/.*?(?:・|及び)|.+/g) : [pick.name];
  const width = Math.max(...lines.map((line) => widthOf(line, font))) + 26;
  const height = 14 + lines.length * 18;
  for (const [c, turn] of seen) {
    if (c !== pick) continue;
    const [tipX, y] = at(c.x, c.y, turn);
    if (tipX < -20 || tipX > W + 20) continue;
    const { y0, y1 } = c.shape.main;
    const x = clamp(tipX, low + width / 2, high - width / 2);
    const edge = width / 2 - height / 2 - 2;
    return { lines, width, height, x, y: y - Math.min(34, 20 + (y1 - y0) * view.k * 0.1) - height / 2 + 16, tip: clamp(tipX, x - edge, x + edge), foot: y - 6 };
  }
  return null;
}
function drawPin({ lines, width, height, x, y, tip, foot }) {
  const r = height / 2;
  g.fillStyle = color.text;
  g.beginPath();
  g.arc(x - width / 2 + r, y, r, Math.PI / 2, Math.PI * 1.5);
  g.arc(x + width / 2 - r, y, r, -Math.PI / 2, Math.PI / 2);
  g.closePath();
  g.moveTo(tip + 7, y + r - 2);
  g.lineTo(tip, Math.max(foot, y + r + 7));
  g.lineTo(tip - 7, y + r - 2);
  g.fill();
  g.fillStyle = color.bg;
  g.font = text(700, 15);
  lines.forEach((line, i) => g.fillText(line, x, y + 1 + (i - (lines.length - 1) / 2) * 18));
}

/* ---------- 押した国 ---------- */
function countryAt(px, py, finger) {
  const tag = tags.find(([x0, y0, x1, y1]) => px >= x0 && px <= x1 && py >= y0 && py <= y1);
  if (tag) return tag[4];
  const wrap = (x) => ((x % 1000) + 1000) % 1000;
  const x = wrap(view.x + (px - centerX()) / view.k);
  const y = view.y + (py - centerY()) / view.k;
  const inside = (qx, qy) => countries.find((c) => {
    const b = c.shape.full;
    return qx >= b.x0 && qx <= b.x1 && qy >= b.y0 && qy <= b.y1 && probe.isPointInPath(c.shape.path[1], qx, qy, "evenodd");
  });
  const away = (c) => {
    const dx = Math.abs(c.x - x);
    return Math.hypot(Math.min(dx, 1000 - dx), c.y - y) * view.k;
  };
  const dot = countries.filter(isDot).reduce((near, c) => (near && away(near) <= away(c) ? near : c), null);
  const far = dot ? away(dot) : Infinity;
  const hit = inside(x, y);
  // 国の中を押しても、国の真ん中より丸い印のほうが近ければ、印の国にする
  if (far < (finger ? 13 : 8) && !(hit && away(hit) <= far)) return dot;
  if (hit) return hit;
  if (far < (finger ? 26 : 12)) return dot;
  if (!finger) return null;
  // 指で岸のすぐ外を押したときは、近い国にする
  for (const r of [6, 12, 18]) {
    for (let i = 0; i < 12; i++) {
      const near = inside(x + (Math.cos((i * Math.PI) / 6) * r) / view.k, y + (Math.sin((i * Math.PI) / 6) * r) / view.k);
      if (near) return near;
    }
  }
  return null;
}

// 国が、空いている所の真ん中に収まる見え方
function fitOf(c) {
  const b = c.shape.main;
  const fit = Math.min((roomX() * 0.62) / Math.max(b.x1 - b.x0, 0.5), (roomY() * 0.56) / Math.max(b.y1 - b.y0, 0.5));
  const k = clamp(fit, minimum(), beside.matches ? 5.5 : 4.2);
  const big = (b.x1 - b.x0) * k > 90;
  return { k, x: big ? (b.x0 + b.x1) / 2 : c.x, y: (big ? (b.y0 + b.y1) / 2 : c.y) - 8 / k };
}

function select(c, fromList = false) {
  const had = pick;
  pick = c;
  sheet = "low";
  $("hint").classList.add("off");
  $("tip").hidden = true;
  $("world").hidden = Boolean(c);
  $("country").hidden = !c;
  if (c) $("country").innerHTML = countryPanel(c, data);
  $("scroll").scrollTop = 0;
  $("say").textContent = c ? `${c.name}。英語 ${englishOf(c)}` : "世界全体に戻りました";
  layout();
  if (!c) {
    if (had) go({ ...view }, 300);
    return;
  }
  go(fitOf(c));
  if (fromList) $("name").focus({ preventScroll: true });
}

function setMode(next, language = null) {
  mode = next;
  focus = language;
  $("byLang").setAttribute("aria-pressed", mode === "lang");
  $("byEn").setAttribute("aria-pressed", mode === "en");
  $("legend").hidden = mode !== "en";
  $("chip").hidden = !focus;
  if (focus) {
    const most = countries.filter((c) => c.main === focus).length;
    const also = countries.filter((c) => c.main !== focus && speaks(c, focus)).length;
    $("chip").firstElementChild.innerHTML = `<b>${esc(data.languages[focus])}</b>がおもな言語の国と地域は <b class="num">${most}</b>${also ? `、ほかに 10% 以上の人が話す所が <b class="num">${also}</b>` : ""}`;
    $("say").textContent = $("chip").textContent;
  }
  for (const row of document.querySelectorAll("#world [data-language]")) row.setAttribute("aria-pressed", row.dataset.language === focus);
  measureSolid();
  paint();
}

/* ---------- 指とマウス ---------- */
const fingers = new Map();
let trail = []; // 指の直前の動き。離したあとの滑りに使う
let moved = 0;
let pinch = null;
let tapAt = 0;

const twoFingers = () => {
  const [a, b] = [...fingers.values()];
  return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
};

function press(e) {
  if (e.button) return; // 右クリックなど
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  fly = glide = null;
  $("tip").hidden = true;
  if (fingers.size === 1) {
    moved = 0;
    trail = [[e.clientX, e.clientY, e.timeStamp]];
  } else {
    moved = Infinity;
    pinch = twoFingers();
  }
}

function showTip(e) {
  const c = countryAt(e.clientX, e.clientY, false);
  const tip = $("tip");
  canvas.classList.toggle("over", Boolean(c));
  tip.hidden = !c;
  if (!c) return;
  tip.innerHTML = `${esc(c.name)}<span>${mode === "en" ? `英語 ${englishOf(c)}` : esc(mainLanguage(c))}</span>`;
  tip.style.transform = `translate(${clamp(e.clientX + 14, 8, W - tip.offsetWidth - 8)}px, ${clamp(e.clientY + 18, 8, H - 44)}px)`;
}

function drag(e) {
  const was = fingers.get(e.pointerId);
  if (!was) {
    if (e.pointerType === "mouse") showTip(e);
    return;
  }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 1) {
    const [dx, dy] = [e.clientX - was[0], e.clientY - was[1]];
    moved += Math.hypot(dx, dy);
    if (moved > 7) {
      canvas.classList.add("drag");
      view.x -= dx / view.k;
      view.y -= dy / view.k;
      keepIn(view);
      ask();
    }
    trail = [...trail.slice(-5), [e.clientX, e.clientY, e.timeStamp]];
  } else if (pinch) {
    const now = twoFingers();
    view.x -= (now.x - pinch.x) / view.k;
    view.y -= (now.y - pinch.y) / view.k;
    zoomAt(now.d / pinch.d, now.x, now.y);
    pinch = now;
  }
}

function lift(e) {
  if (!fingers.delete(e.pointerId)) return;
  canvas.classList.remove("drag");
  if (fingers.size) {
    pinch = null;
    trail = [];
    return;
  }
  if (e.type === "pointercancel") return;
  if (moved <= 7) {
    const twice = e.timeStamp - tapAt < 300;
    tapAt = e.timeStamp;
    if (twice) {
      // 続けて 2 回押すと、そこへ寄る
      const was = { ...view };
      zoomAt(2, e.clientX, e.clientY);
      const to = { ...view };
      Object.assign(view, was);
      go(to, 300);
      return;
    }
    const c = countryAt(e.clientX, e.clientY, e.pointerType !== "mouse");
    if (c !== pick) select(c);
    return;
  }
  const [a, b] = [trail[0], trail.at(-1)];
  if (b && b[2] > a[2] && e.timeStamp - b[2] < 60 && !still.matches) {
    glide = { x: (b[0] - a[0]) / (b[2] - a[2]), y: (b[1] - a[1]) / (b[2] - a[2]), last: performance.now() };
    ask();
  }
}

/* ---------- つまみ (欄を広げる) ---------- */
function listenGrab() {
  const [panel, grab] = [$("panel"), $("grab")];
  let from = null;
  let far = 0;
  const end = (e) => {
    if (!from) return;
    const cut = e.type === "pointercancel"; // 途中で打ち切られた。このときは click が来ない
    const up = cut ? 0 : from.y - e.clientY;
    from = null;
    panel.classList.remove("pull");
    if (far <= 6) return;
    if (cut) far = 0;
    if (Math.abs(up) > 30) sheet = up > 0 ? "high" : "low";
    layout();
    ask();
  };
  grab.addEventListener("pointerdown", (e) => {
    grab.setPointerCapture(e.pointerId);
    from = { y: e.clientY, height: panel.offsetHeight };
    far = 0;
    panel.classList.add("pull");
  });
  grab.addEventListener("pointermove", (e) => {
    if (!from) return;
    far = Math.max(far, Math.abs(e.clientY - from.y));
    document.documentElement.style.setProperty("--sheet", `${clamp(from.height + from.y - e.clientY, 120, H * 0.88)}px`);
  });
  grab.addEventListener("pointerup", end);
  grab.addEventListener("pointercancel", end);
  grab.addEventListener("click", () => {
    const pulled = far > 6; // 引いたあとの click は、数えない
    far = 0;
    if (pulled) return;
    sheet = sheet === "high" ? "low" : "high";
    layout();
    ask();
  });
  panel.addEventListener("transitionend", () => {
    measureSolid();
    ask();
  });
}

/* ---------- 国を探す ---------- */
function listenSearch() {
  const list = $("hits");
  const rows = [...list.querySelectorAll("button")].map((el) => ({ el, keys: keysOf(el.querySelector("b").textContent, el.querySelector("small").textContent) }));
  const search = () => {
    const query = $("q").value;
    const hits = rows.map((r) => ({ ...r, score: match(query, r.keys) }));
    for (const r of hits) r.el.hidden = r.score === 0;
    list.append(...hits.sort((a, b) => b.score - a.score).map((r) => r.el)); // 同じ点なら、人口の多い順のまま
    $("no-hit").hidden = hits.some((r) => r.score > 0);
    $("find-body").scrollTop = 0;
  };
  $("open").addEventListener("click", () => {
    $("q").value = "";
    search();
    $("find").showModal();
    $("q").focus();
  });
  $("shut").addEventListener("click", () => $("find").close());
  $("find").addEventListener("click", (e) => {
    if (e.target === $("find")) $("find").close(); // 窓の外を押した
  });
  $("q").addEventListener("input", search);
  list.addEventListener("click", (e) => {
    const row = e.target.closest("[data-id]");
    if (!row) return;
    $("find").close();
    select(countries.find((c) => c.id === row.dataset.id), true);
  });
}

function listen() {
  addEventListener("pageshow", ask); // 「戻る」で前のまま出し直したとき、Safari では地図だけが消えることがある
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("pointerleave", () => {
    $("tip").hidden = true;
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    fly = glide = null;
    $("tip").hidden = true;
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY);
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrow) {
      e.preventDefault();
      const v = fly ? fly.to : view;
      go({ k: v.k, x: v.x + (arrow[0] * 110) / v.k, y: v.y + (arrow[1] * 110) / v.k }, 220);
    } else if (e.key === "+" || e.key === "-") {
      step(e.key === "+" ? 1.8 : 1 / 1.8);
    }
  });
  $("plus").addEventListener("click", () => step(1.8));
  $("minus").addEventListener("click", () => step(1 / 1.8));
  $("all").addEventListener("click", () => {
    if (pick) select(null);
    go(whole());
  });
  $("byLang").addEventListener("click", () => setMode("lang"));
  $("byEn").addEventListener("click", () => setMode("en"));
  // 押したボタンが消えるので、キーボードの人が迷わないように、次に使う所へ移る
  $("chip").lastElementChild.addEventListener("click", () => {
    const row = document.querySelector(`#world [data-language="${focus}"]`);
    setMode("lang");
    row.focus({ preventScroll: true });
  });
  $("country").addEventListener("click", (e) => {
    if (!e.target.closest("#close")) return;
    select(null);
    canvas.focus({ preventScroll: true });
  });
  $("world").addEventListener("click", (e) => {
    const language = e.target.closest("[data-language]")?.dataset.language;
    if (!language) return;
    if (focus === language) {
      setMode("lang");
      return;
    }
    setMode("lang", language);
    sheet = "low";
    layout();
    if (!beside.matches) $("scroll").scrollTop = 0;
    go(whole());
  });
  listenGrab();
  listenSearch();
}

/* ---------- はじめ ---------- */
const load = async (path) => {
  const res = await fetch(new URL(path, import.meta.url));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

async function start() {
  const [map, json] = await Promise.all([load("../maps/world.json"), load("data.json")]);
  const built = build(map);
  data = json;
  cells = built.cells;
  countries = data.countries.map((c) => ({ ...c, x: toX(c.lon), y: toY(c.lat), shape: built.shapes.get(c.id) }));
  labelled = [...countries].sort((a, b) => a.rank - b.rank || b.population - a.population);
  const known = new Set(countries.map((c) => c.id));
  unnamed = [...built.shapes].filter(([id]) => !known.has(id)).map(([, shape]) => shape);

  readColors();
  layout();
  Object.assign(view, keepIn(home()));
  paint(false);
  listen();
  let width = W;
  new ResizeObserver(() => {
    layout();
    if (W !== width) {
      fly = glide = null;
      Object.assign(view, pick ? fitOf(pick) : home());
    }
    width = W;
    keepIn(view);
    ask();
  }).observe(canvas);
  canvas.removeAttribute("aria-busy");

  // 書体は使う字だけが届くので、名札の字を渡して読み込み、届いたら描き直す
  const letters = [...new Set(countries.flatMap((c) => [...c.name, ...mainLanguage(c)]).concat([..."太平洋大西インド約"]))].join("");
  await Promise.all([document.fonts.load(text(700, 14), letters), document.fonts.load(text(500, 13), letters), document.fonts.load(number(16), "0123456789%")]);
  widths.clear();
  ask();
}

start().catch((e) => {
  console.error(e);
  if (!canvas.hasAttribute("aria-busy")) return; // 地図は出ている。書体だけが届かなかった
  $("hint").setAttribute("role", "alert");
  $("hint").classList.add("failed");
  $("hint").textContent = "地図を読み込めませんでした。ページを読み込み直してください";
});
