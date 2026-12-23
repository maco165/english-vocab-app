// 静的なページのグラフ。値はいつも文字でも出す (長さや色が読み取れなくても分かるように)。
// 色は src/tokens.css の --chart-1〜3。色の見え方が違っても見分けられる組か、検査して決めた
const part = (x, max) => +(x / max).toFixed(4);

// 色と名前の対応。items: [[クラス, 名前]]
export const key = (items) => `<p class="chart-key">${items.map(([c, name]) => `<span class="${c}">${name}</span>`).join("")}</p>`;

// 横の棒。rows: { name, value, to, text, cls }。to は幅がある値の大きいほう (薄く延ばす)。cls は色 (c1〜c3) か、比べる相手として薄く描く is-weak
export const bars = (rows, max = Math.max(...rows.map((r) => r.to ?? r.value))) => `<ul class="chart-bars">
${rows.map((r) => `<li${r.cls ? ` class="${r.cls}"` : ""}><b>${r.name}</b><div style="--v:${part(r.to ?? r.value, max)}${r.to ? `;--solid:${part(r.value, r.to) * 100}%` : ""}"><i></i><span>${r.text}</span></div></li>`).join("\n")}
</ul>`;

// 2 つの値を並べる棒。rows: { name, values: [値, 値], texts: [文字, 文字] }
export const pairs = (rows, max) => `<ul class="chart-pairs">
${rows.map((r) => `<li><b>${r.name}</b><div>${r.values.map((v, i) => `<div style="--v:${part(v, max)}"><i class="c${i + 1}"></i><span>${r.texts[i]}</span></div>`).join("")}</div></li>`).join("\n")}
</ul>`;

// 全体を 100 とした帯。rows: { name, values, text }、classes は values と同じ並び
export const stack = (rows, classes) => `<ul class="chart-stack">
${rows.map((r) => `<li><b>${r.name}</b><span>${r.text}</span><div>${r.values.map((v, i) => `<i class="${classes[i]}" style="flex-grow:${v}"></i>`).join("")}</div></li>`).join("\n")}
</ul>`;

// 目盛りの上の点と幅。rows: { name, text, at か dots (いくつもの点), from, to, cls }、bands: { from, to, name }、ticks: [位置, 文字]
export function track({ rows, ticks, bands = [], min = 0, max }) {
  const at = (x) => `${+(((x - min) / (max - min)) * 100).toFixed(2)}%`;
  const span = (r) => `left:${at(r.from)};right:calc(100% - ${at(r.to)})`;
  return `<div class="chart-track">
${bands.length === 0 ? "" : `<p class="chart-bands">${bands.map((b) => `<span>${b.name}</span>`).join("")}</p>`}
<div class="chart-plot">
${ticks.map(([x]) => `<i class="tick" style="left:${at(x)}"></i>`).join("")}${bands.map((b) => `<i class="band" style="${span(b)}"></i>`).join("")}
<ul>
${rows.map((r) => `<li${r.cls ? ` class="${r.cls}"` : ""}><b>${r.name}</b><span>${r.text}</span><div>${r.from === undefined ? "" : `<i class="range" style="${span(r)}"></i>`}${(r.dots ?? [r.at]).filter((x) => x !== undefined).map((x) => `<i class="dot" style="left:${at(x)}"></i>`).join("")}</div></li>`).join("\n")}
</ul>
</div>
<p class="chart-axis" aria-hidden="true">${ticks.map(([x, text]) => `<span${{ "0%": ' class="start"', "100%": ' class="end"' }[at(x)] ?? ""} style="left:${at(x)}">${text}</span>`).join("")}</p>
</div>`;
}

// 折れ線。series: { name, values, note: [何番目の点か, 文字, 点の下に書くか] }、xs: [位置, 文字]。横は xMin から、縦は yMin〜100% で step ごとに目盛り。line の高さに目安の線を引く
export function lines({ series, xs, xMin = 0, yMin, step = 10, line, label }) {
  const [W, H, L, R, T, B] = [420, 300, 52, 84, 24, 44];
  const xMax = xs.at(-1)[0];
  const x = (v) => +(L + ((v - xMin) / (xMax - xMin)) * (W - L - R)).toFixed(1);
  const y = (v) => +(T + ((100 - v) / (100 - yMin)) * (H - T - B)).toFixed(1);
  // 右端の名前は、近すぎれば上下に離す
  const names = series.map((s, i) => ({ i, y: y(s.values.at(-1)) })).sort((a, b) => a.y - b.y);
  names.forEach((a, k) => {
    const gap = k > 0 ? 18 - (a.y - names[k - 1].y) : 0;
    if (gap > 0) {
      names[k - 1].y -= gap / 2;
      a.y += gap / 2;
    }
  });
  const nameY = (i) => +(names.find((a) => a.i === i).y + 5).toFixed(1);
  const grid = Array.from({ length: (100 - yMin) / step + 1 }, (_, i) => yMin + i * step);
  return `<svg class="chart-lines" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
${grid.map((v) => `<path class="grid" d="M${L} ${y(v)}H${W - R}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("")}
<path class="goal" d="M${L} ${y(line)}H${W - R}"/>
${xs.map(([v, text]) => `<text x="${x(v)}" y="${H - B + 22}" text-anchor="middle">${text}</text>`).join("")}
${series.map((s, i) => `<g class="c${i + 1}"><path d="M${s.values.map((v, j) => `${x(xs[j][0])} ${y(v)}`).join("L")}"/>${s.values.map((v, j) => `<circle cx="${x(xs[j][0])}" cy="${y(v)}" r="5"/>`).join("")}</g>
<text class="name" x="${W - R + 10}" y="${nameY(i)}">${s.name}</text>${s.note ? `<text class="note" x="${x(xs[s.note[0]][0])}" y="${+(y(s.values[s.note[0]]) + (s.note[2] ? 24 : -12)).toFixed(1)}" text-anchor="middle">${s.note[1]}</text>` : ""}`).join("\n")}
</svg>`;
}

// 散らばり。points: { name, x, y, cls, side (名前を書く向き) }、x と y: { min, max, ticks: [[位置, 文字]] }
export function scatter({ points, x, y, label }) {
  const [W, H, L, R, T, B] = [440, 380, 52, 14, 16, 40];
  const px = (v) => +(L + ((v - x.min) / (x.max - x.min)) * (W - L - R)).toFixed(1);
  const py = (v) => +(T + ((y.max - v) / (y.max - y.min)) * (H - T - B)).toFixed(1);
  const SIDE = { left: [-11, 5, "end"], right: [11, 5, "start"], top: [0, -12, "middle"], bottom: [0, 22, "middle"] };
  return `<svg class="chart-lines" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
${y.ticks.map(([v, t]) => `<path class="grid" d="M${L} ${py(v)}H${W - R}"/><text x="${L - 8}" y="${py(v) + 4}" text-anchor="end">${t}</text>`).join("")}
${x.ticks.map(([v, t, anchor = "middle"]) => `<text x="${px(v)}" y="${H - B + 24}" text-anchor="${anchor}">${t}</text>`).join("")}
${points.map((p) => {
    const [dx, dy, anchor] = SIDE[p.side];
    return `<circle class="${p.cls}" cx="${px(p.x)}" cy="${py(p.y)}" r="7"><title>${p.name}</title></circle><text class="name" x="${px(p.x) + dx}" y="${py(p.y) + dy}" text-anchor="${anchor}">${p.name}</text>`;
  }).join("\n")}
</svg>`;
}
