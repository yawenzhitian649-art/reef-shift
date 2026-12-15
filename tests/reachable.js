// Independent spawn flood over movement inputs. No test-only relocation across a wall.
import { maps, nearby } from "../src/maps/approved.js";
import { move } from "../src/player/move.js";
import { devices } from "../src/maps/equipment.js";
import assert from "node:assert/strict";
for (const m of maps) {
  const seen = new Set(),
    points = [],
    links = new Set();
  const key = (x, y) => Math.round(x / 16) * 10000 + Math.round(y / 16);
  function add(x, y) {
    if (!seen.has(key(x, y))) {
      seen.add(key(x, y));
      points.push([x, y]);
    }
  }
  add(...m.spawn);
  for (const [x, y] of points) {
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      if (seen.has(key(x + dx * 16, y + dy * 16))) continue;
      const q = { x, y, steps: 0 };
      move(q, m, [dx, dy], 16 / 345, 1.5);
      add(q.x, q.y);
    }
    if (m.links.length) {
      const a = nearby(m, { x, y });
      if (a.dest) {
        links.add(a.dest);
        add(...a.dest);
      }
    }
  }
  const required = [
    ...devices[m.id],
    ...m.links.flat(),
    ...m.locations,
    ...m.vents,
    ...m.paths.flatMap((row) =>
      Array.from({ length: row.length / 2 }, (_, i) =>
        m.point(...row.slice(i * 2, i * 2 + 2)),
      ),
    ),
  ];
  const missing = required.filter(
    ([x, y]) =>
      !points.some(
        ([u, v]) => Math.hypot(x - u, y - v) < 25 && m.visible(x, y, u, v),
      ),
  );
  console.log(
    "map",
    m.id + 1,
    "visited",
    points.length,
    "targets",
    required.length,
    "missing",
    missing,
    "link ends",
    links.size,
  );
  assert.deepEqual(missing, []);
  assert.equal(links.size, m.links.length * 2);
}
