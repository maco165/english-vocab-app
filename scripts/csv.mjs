// CSV の読み書き (RFC 4180)。表計算で文字化けしないよう BOM を付けて書く。

export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  const endRow = () => {
    row.push(cell);
    cell = "";
    if (row.length > 1 || row[0] !== "") rows.push({ line: rowLine, cells: row });
    row = [];
  };

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "\n") line++;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        if (i + 1 < src.length && !",\r\n".includes(src[i + 1])) {
          throw new Error(`${rowLine} 行目: 閉じた引用符の後ろに文字があります`);
        }
      }
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      endRow();
      rowLine = line;
    } else if (c !== "\r") cell += c;
  }
  if (quoted) throw new Error(`${rowLine} 行目: 引用符が閉じていません`);
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

export function formatCsv(header, rows) {
  const cell = (v) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",") + "\n").join("");
}
