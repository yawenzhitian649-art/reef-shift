import assert from "node:assert/strict";
import { Room, version } from "../src/core/room.js";
import { maps } from "../src/maps/approved.js";
const m = maps[0],
  r = new Room(4, "a");
for (let i = 1; i < 4; i++) r.add(i, { name: "b" + i, v: version });
r.command(0, { t: "start" }, 0);
const g = r.match,
  [p, q, t, b] = g.all();
p.job = q.job = t.job = "crew";
b.job = "impostor";
let time = 10000;
for (const [i, [x, y]] of m.vents.entries()) {
  Object.assign(b, { x, y });
  assert(m.free(x, y));
  r.command(b.id, { t: "use" }, time++);
  assert.equal(b.vent, i);
  r.command(b.id, { t: "vent", dir: 1 }, time++);
  assert(b.vent >= 0 && b.vent !== i);
  const dest = b.vent;
  assert.deepEqual([b.x, b.y], m.vents[dest]);
  r.command(b.id, { t: "use" }, time++);
  assert.equal(b.vent, -1);
  assert(m.free(b.x, b.y));
  console.log("PASS vent", i, "to", dest, "and exit");
}
const full = new Room(15, "host");
for (let i = 1; i < 15; i++) full.add(i, { name: "guest" + i, v: version });
full.command(0, { t: "start" }, 0);
const group = full.match.all();
assert.equal(group.length, 15);
const orig = group.map(({ x, y }) => [x, y]);
for (let i = 1; i <= 10; i++) {
  for (const player of group)
    full.command(player.id, { t: "move", seq: i, x: 1, y: 0 }, time);
  full.tick((time += 50), 0.05);
}
group.forEach(({ x, y }, i) =>
  assert(
    m.free(x, y) && Math.hypot(x - orig[i][0], y - orig[i][1]) > 0,
    "player " + i,
  ),
);
console.log("PASS concurrent input and displacement, 15/15 including host");
