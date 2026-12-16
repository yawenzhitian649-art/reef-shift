import assert from "node:assert/strict";
import { Room, version } from "../src/core/room.js";
import { cabins as rooms } from "../src/maps/rooms14.js";
import { devices, inReach, doors } from "../src/maps/equipment.js";
import { maps } from "../src/maps/approved.js";
import { jobs } from "../src/tasks/catalog.js";
const m = maps[1],
  r = new Room(4, "a");
for (let i = 1; i < 4; i++) r.add(i, { name: "b" + i, v: version });
r.mapId = 1;
r.command(0, { t: "start" }, 0);
const g = r.match,
  [p, q, t, b] = g.all();
p.job = q.job = t.job = "crew";
b.job = "impostor";
let time = 10000;
for (const room of rooms)
  for (const {
    id,
    p: [x, y],
    w,
    h,
  } of room.items) {
    if (/^M/.test(id)) {
      assert(!m.free(x, y, 0));
      for (const [dx, dy] of [
        [w / 2, 0],
        [0, h / 2],
      ]) {
        assert(
          !m.visible(x - dx - 25, y - dy - 25, x + dx + 25, y + dy + 25),
          id,
        );
      }
      console.log("PASS", id, "solid and occluded");
    } else if (id.startsWith("T")) {
      const k = +id.slice(1) - 1;
      assert.deepEqual(devices[1][k], [x, y]);
      p.order = [k, 6];
      Object.assign(p, { x: x + 300, y });
      assert(!inReach(m, p, k));
      r.command(0, { t: "begin", id: k }, time++);
      assert(!p.work);
      Object.assign(p, { x, y });
      assert(m.free(x, y) && inReach(m, p, k));
      r.command(0, { t: "begin", id: k }, time++);
      assert.equal(p.work?.id, k);
      r.command(0, { t: "finish", id: k }, (time += jobs[k][3] + 5));
      assert(p.tasks.has(k));
      p.tasks.clear();
      console.log("PASS", id, "range + completion");
    }
  }
for (const door of doors[1].keys()) {
  const [x, y, v] = doors[1][door];
  Object.assign(p, { x: x - (v ? 55 : 0), y: y - (v ? 0 : 55) });
  Object.assign(q, { x: x + (v ? 55 : 0), y: y + (v ? 0 : 55) });
  assert(g.see(p, q));
  g.fault = { id: 4, door };
  assert(!g.see(p, q));
  g.fault = null;
}
console.log("PASS open vs closed sight A B C D");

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
