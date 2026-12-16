import { maps } from "../src/maps/approved.js";
const m = maps[1],
  s = 22,
  cols = Math.ceil(m.w / s);
const xy = (k) => [(k % cols) * s, Math.floor(k / cols) * s];
const goals = [
  [1810, 3280],
  [666, 3000],
  [642, 1575],
  [1240, 710],
  [3070, 720],
  [3835, 1625],
  [3960, 2615],
  [2300, 1750],
  [2510, 3260],
  [3500, 3330],
];
const result = [];
function segment(a, b) {
  const [x, y] = xy(a),
    [u, v] = xy(b),
    n = Math.ceil(Math.hypot(x - u, y - v) / 5);
  for (let i = 0; i <= n; i++)
    if (!m.free(x + ((u - x) * i) / n, y + ((v - y) * i) / n, 38)) return false;
  return true;
}
let pos;
for (const [x, y] of goals) {
  let dest;
  for (let t = 0; t < 10 && !dest; t++)
    for (let a = -t; a <= t; a++)
      for (let b = -t; b <= t; b++) {
        let k = Math.round(x / s) + a + cols * (Math.round(y / s) + b);
        if (!dest && m.free(...xy(k), 40)) dest = k;
      }
  if (!dest) throw Error("destination");
  if (!pos) {
    result.push(xy(dest));
    pos = dest;
    continue;
  }
  const back = new Map([[pos, null]]),
    queue = [pos];
  for (const k of queue) {
    if (k === dest) break;
    for (const d of [
      cols,
      -cols,
      1,
      -1,
      cols + 1,
      cols - 1,
      -cols + 1,
      -cols - 1,
    ]) {
      let j = k + d;
      if (!back.has(j) && m.free(...xy(j), 38)) {
        queue.push(j);
        back.set(j, k);
      }
    }
  }
  if (!back.has(dest)) throw Error("no path " + [x, y]);
  let line = [];
  for (let j = dest; j !== null; j = back.get(j)) line.unshift(j);
  for (let i = 0; i < line.length - 1;) {
    let j = line.length - 1;
    while (j > i + 1 && !segment(line[i], line[j])) j--;
    result.push(xy(line[j]));
    i = j;
  }
  pos = dest;
}
console.log(JSON.stringify(result));
