// 国の形 (public/maps/world.json) を、地図に描ける形にする。
// 図法は Patterson。形のゆがみが少なく、左右が切れ目なくつながる。世界の横幅を 1000 とする
const projectY = (lat) => {
  const p = (lat * Math.PI) / 180;
  const q = p * p;
  return p * (1.0148 + q * q * (0.23185 + q * (-0.14499 + q * 0.02406)));
};
const TOP = projectY(84);
export const toX = (lon) => (lon + 180) / 0.36;
export const toY = (lat) => ((TOP - projectY(lat)) * 1000) / (2 * Math.PI);
export const HEIGHT = toY(-57); // 南極は入れない

// 国境の線を 1 本ずつ、点の並び [x, y, 東経 180 度の線の上か] にする
export const decode = ({ t: { scale, translate }, a }) =>
  a.map((line) => {
    let x = 0;
    let y = 0;
    return line.map(([dx, dy]) => {
      x += dx;
      y += dy;
      const lon = x * scale[0] + translate[0];
      return [toX(lon), toY(y * scale[1] + translate[1]), Math.abs(lon) > 179.99];
    });
  });

// 線をつないで、1 周の形にする。負の番号は、逆向きに使う線
export function ringOf(numbers, lines) {
  const parts = numbers.map((n) => (n < 0 ? lines[~n]?.slice().reverse() : lines[n]));
  return parts.every(Boolean) ? parts.flatMap((p, i) => (i ? p.slice(1) : p)) : null;
}

const area = (ring) => Math.abs(ring.reduce((sum, p, i) => {
  const q = ring[(i + 1) % ring.length];
  return sum + p[0] * q[1] - q[0] * p[1];
}, 0) / 2);

const boxOf = (points) => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
const join = (boxes) => ({
  x0: Math.min(...boxes.map((b) => b.x0)), x1: Math.max(...boxes.map((b) => b.x1)),
  y0: Math.min(...boxes.map((b) => b.y0)), y1: Math.max(...boxes.map((b) => b.y1)),
});

// 引いて見るときの線。点を間引き、ごく小さい島は省く (null)
function thin(line) {
  const last = line.at(-1);
  let kept = line[0];
  const points = line.filter((p, i) => {
    const keep = i === 0 || p === last || Math.hypot(p[0] - kept[0], p[1] - kept[1]) > 0.9;
    if (keep) kept = p;
    return keep;
  });
  const closed = last[0] === line[0][0] && last[1] === line[0][1];
  return closed && (points.length < 5 || area(line) < 0.8) ? null : points;
}

function trace(path, line) {
  let pen = false;
  for (let i = 1; i < line.length; i++) {
    // 東経 180 度で切った所は、国境でも岸でもないので描かない
    if (line[i][2] && line[i - 1][2]) {
      pen = false;
      continue;
    }
    if (!pen) path.moveTo(line[i - 1][0], line[i - 1][1]);
    path.lineTo(line[i][0], line[i][1]);
    pen = true;
  }
}

const CELL = 62.5;

// どれも [間引いた線, 細かい線] の 2 つを持つ。cells は、見えている所だけ描くための、線のます目。
// shapes は国ごとの塗り (path) とふち (edge)。main は本土の範囲 (遠い領土を除く)、full は全部の範囲
export function build(map) {
  const fine = decode(map);
  const rough = fine.map(thin);
  const uses = new Map(); // 1 つの国だけが使う線は、岸
  for (const [, polygons] of map.g) {
    for (const n of polygons.flat(2)) uses.set(n < 0 ? ~n : n, (uses.get(n < 0 ? ~n : n) ?? 0) + 1);
  }

  const cells = new Map();
  fine.forEach((line, n) => {
    const box = boxOf(line);
    const key = `${Math.floor((box.x0 + box.x1) / 2 / CELL)} ${Math.floor((box.y0 + box.y1) / 2 / CELL)}`;
    const cell = cells.get(key) ?? { ...box, line: [new Path2D(), new Path2D()], coast: [new Path2D(), new Path2D()] };
    Object.assign(cell, join([cell, box]));
    [rough[n], line].forEach((l, level) => {
      if (!l) return;
      trace(cell.line[level], l);
      if (uses.get(n) === 1) trace(cell.coast[level], l);
    });
    cells.set(key, cell);
  });

  const shapes = new Map(map.g.map(([id, polygons]) => {
    const path = [new Path2D(), new Path2D()];
    const edge = [new Path2D(), new Path2D()];
    const parts = [];
    for (const polygon of polygons) {
      polygon.forEach((numbers, hole) => {
        [rough, fine].forEach((lines, level) => {
          const ring = ringOf(numbers, lines);
          if (!ring) return;
          ring.forEach(([x, y], i) => (i ? path[level].lineTo(x, y) : path[level].moveTo(x, y)));
          path[level].closePath();
          trace(edge[level], ring);
        });
        const ring = ringOf(numbers, fine);
        if (!hole) parts.push({ size: area(ring), ...boxOf(ring) });
      });
    }
    parts.sort((a, b) => b.size - a.size);
    const middle = (b) => (b.x0 + b.x1) / 2;
    const near = parts.filter((p) => p.size > parts[0].size * 0.04 && Math.abs(middle(p) - middle(parts[0])) < 70);
    return [id, { path, edge, main: join(near), full: join(parts) }];
  }));
  return { cells: [...cells.values()], shapes };
}
