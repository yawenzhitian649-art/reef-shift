import { maps, nearby } from "../src/maps/approved.js";
import { Room, version, validState } from "../src/core/room.js";
import assert from "node:assert/strict";
for (let m of maps) {
  let r = new Room(15, "プレイヤー1");
  for (let i = 1; i < 15; i++) r.add(i, { name: "p" + i, v: version });
  r.command(0, { t: "plan", mapId: m.id });
  r.command(0, { t: "start" });
  assert(validState(r.snapshot()));
  for (let p of r.members.values()) assert(m.free(p.x, p.y));
  let q = [m.spawn],
    seen = new Set();
  for (let [x, y] of q) {
    for (let pair of m.links.slice(0, 3))
      for (let i = 0; i < 2; i++) {
        let [u, v] = pair[i],
          dest = pair[1 - i];
        if (Math.hypot(x - u, y - v) < 100 && !q.includes(dest)) q.push(dest);
      }
    for (let [dx, dy] of [
      [25, 0],
      [-25, 0],
      [0, 25],
      [0, -25],
    ]) {
      let a = x + dx,
        b = y + dy,
        key = a * 100000 + b;
      if (!seen.has(key) && m.free(a, b)) {
        seen.add(key);
        q.push([a, b]);
      }
    }
  }
  const missed = m.locations
    .map(([x, y], i) =>
      q.some(([a, b]) => Math.hypot(x - a, y - b) < 30) ? "" : m.rooms[i][4],
    )
    .filter(Boolean);
  assert.deepEqual(missed, []);
  console.log(m.id, q.length, missed);
  for (let [a, b] of m.links) {
    let p = r.members.get(0);
    p.x = a[0];
    p.y = a[1];
    r.command(0, { t: "use" }, 0);
    r.tick(2500, 0.05);
    assert.deepEqual([p.x, p.y], b);
  }
  const [entry, i, obstructed, j] = [
    [[56, 165], 0, [135, 252], 3],
    [[337, 126], 1, [337, 162], 0],
    [[692, 302], 8, [692, 302], 9],
  ][m.id];
  assert(m.visible(...m.point(...entry), ...m.vents[i]));
  assert(!m.visible(...m.point(...obstructed), ...m.vents[j]));
  for (let v of m.vents) assert(m.free(...v));
  for (let b of m.blocks)
    assert(!m.free(...m.point((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)));
}
