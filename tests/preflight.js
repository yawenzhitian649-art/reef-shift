import { maps } from "../src/maps/approved.js";
import { devices, inReach } from "../src/maps/equipment.js";
import { routes } from "../src/maps/routes.js";
for (let m of maps) {
  console.log(
    m.id,
    "devices",
    devices[m.id].map(([x, y], i) => (m.free(x, y) ? m.roomAt(x, y) : "NG")),
  );
  for (let [i, line] of m.paths.entries()) {
    let bad = [];
    for (let j = 2; j < line.length; j += 2) {
      let [x, y, a, b] = line.slice(j - 2, j + 2),
        n = Math.ceil(Math.hypot(a - x, b - y) * 2);
      for (let t = 0; t <= n; t++) {
        let u = x + ((a - x) * t) / n,
          v = y + ((b - y) * t) / n;
        if (!m.free(...m.point(u, v))) bad.push([Math.round(u), Math.round(v)]);
      }
    }
    if (bad.length) console.log(i + 1, routes[m.id][i][0], bad[0], bad.at(-1));
  }
}
