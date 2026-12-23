// 静的なページのグラフ。値はいつも文字でも出す (長さや色が読み取れなくても分かるように)。
// 色は src/tokens.css の --chart-1〜3。色の見え方が違っても見分けられる組か、検査して決めた
const part = (x, max) => +(x / max).toFixed(4);

// 色と名前の対応。items: [[クラス, 名前]]
export const key = (items) => `<p class="chart-key">${items.map(([c, name]) => `<span class="${c}">${name}</span>`).join("")}</p>`;

// 横の棒。rows: { name, value, text, weak }。weak は、比べる相手として薄く描く
export const bars = (rows, max = Math.max(...rows.map((r) => r.value))) => `<ul class="chart-bars">
${rows.map((r) => `<li${r.weak ? ' class="is-weak"' : ""}><b>${r.name}</b><div style="--v:${part(r.value, max)}"><i></i><span>${r.text}</span></div></li>`).join("\n")}
</ul>`;

// 2 つの値を並べる棒。rows: { name, values: [値, 値], texts: [文字, 文字] }
export const pairs = (rows, max) => `<ul class="chart-pairs">
${rows.map((r) => `<li><b>${r.name}</b><div>${r.values.map((v, i) => `<div style="--v:${part(v, max)}"><i class="c${i + 1}"></i><span>${r.texts[i]}</span></div>`).join("")}</div></li>`).join("\n")}
</ul>`;

// 全体を 100 とした帯。rows: { name, values, text }、classes は values と同じ並び
export const stack = (rows, classes) => `<ul class="chart-stack">
${rows.map((r) => `<li><b>${r.name}</b><span>${r.text}</span><div>${r.values.map((v, i) => `<i class="${classes[i]}" style="flex-grow:${v}"></i>`).join("")}</div></li>`).join("\n")}
</ul>`;

// 目盛りの上の点と幅。rows: { name, text, at, from, to, weak }、bands: { from, to, name }、ticks: [位置, 文字]
export function track({ rows, ticks, bands = [], min = 0, max }) {
  const at = (x) => `${+(((x - min) / (max - min)) * 100).toFixed(2)}%`;
  const span = (r) => `left:${at(r.from)};right:calc(100% - ${at(r.to)})`;
  return `<div class="chart-track">
${bands.length === 0 ? "" : `<p class="chart-bands">${bands.map((b) => `<span>${b.name}</span>`).join("")}</p>`}
<div class="chart-plot">
${ticks.map(([x]) => `<i class="tick" style="left:${at(x)}"></i>`).join("")}${bands.map((b) => `<i class="band" style="${span(b)}"></i>`).join("")}
<ul>
${rows.map((r) => `<li${r.weak ? ' class="is-weak"' : ""}><b>${r.name}</b><span>${r.text}</span><div>${r.from === undefined ? "" : `<i class="range" style="${span(r)}"></i>`}${r.at === undefined ? "" : `<i class="dot" style="left:${at(r.at)}"></i>`}</div></li>`).join("\n")}
</ul>
</div>
<p class="chart-axis" aria-hidden="true">${ticks.map(([x, text]) => `<span${{ "0%": ' class="start"', "100%": ' class="end"' }[at(x)] ?? ""} style="left:${at(x)}">${text}</span>`).join("")}</p>
</div>`;
}

// 折れ線。series: { name, values, note: [何番目の点か, 文字] }、xs: [位置, 文字]。縦は % で、line の高さに目安の線を引く
export function lines({ series, xs, yMin, line, label }) {
  const [W, H, L, R, T, B] = [420, 300, 52, 84, 24, 44];
  const xMax = xs.at(-1)[0];
  const x = (v) => +(L + (v / xMax) * (W - L - R)).toFixed(1);
  const y = (v) => +(T + ((100 - v) / (100 - yMin)) * (H - T - B)).toFixed(1);
  const grid = Array.from({ length: (100 - yMin) / 10 + 1 }, (_, i) => yMin + i * 10);
  return `<svg class="chart-lines" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
${grid.map((v) => `<path class="grid" d="M${L} ${y(v)}H${W - R}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("")}
<path class="goal" d="M${L} ${y(line)}H${W - R}"/>
${xs.map(([v, text]) => `<text x="${x(v)}" y="${H - B + 22}" text-anchor="middle">${text}</text>`).join("")}
${series.map((s, i) => `<g class="c${i + 1}"><path d="M${s.values.map((v, j) => `${x(xs[j][0])} ${y(v)}`).join("L")}"/>${s.values.map((v, j) => `<circle cx="${x(xs[j][0])}" cy="${y(v)}" r="5"/>`).join("")}</g>
<text class="name" x="${W - R + 10}" y="${y(s.values.at(-1)) + 5}">${s.name}</text>${s.note ? `<text class="note" x="${x(xs[s.note[0]][0])}" y="${y(s.values[s.note[0]]) - 12}" text-anchor="middle">${s.note[1]}</text>` : ""}`).join("\n")}
</svg>`;
}
