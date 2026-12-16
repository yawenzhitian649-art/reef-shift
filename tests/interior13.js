import assert from "node:assert/strict";
import { Room, version } from "../src/core/room.js";
import { rooms } from "../src/maps/rooms14.js";
import { devices, inReach, doors } from "../src/maps/equipment.js";
import { maps } from "../src/maps/approved.js";
import { jobs } from "../src/tasks/catalog.js";
const m = maps[0],
  r = new Room(4, "a");
for (let i = 1; i < 4; i++) r.add(i, { name: "b" + i, v: version });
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
    if (/^[FL]/.test(id)) {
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
      assert.deepEqual(devices[0][k], [x, y]);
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
for (const door of doors[0].keys()) {
  const [x, y, v] = doors[0][door];
  Object.assign(p, { x: x - (v ? 55 : 0), y: y - (v ? 0 : 55) });
  Object.assign(q, { x: x + (v ? 55 : 0), y: y + (v ? 0 : 55) });
  assert(g.see(p, q));
  g.fault = { id: 4, door };
  assert(!g.see(p, q));
  g.fault = null;
}
console.log("PASS open vs closed sight A B C D");
for (const {
  id,
  p: [x, y],
  w,
  h,
} of rooms[0].items.slice(0, 3))
  for (const horizontal of [-1, 0, 1])
    for (const vertical of [-1, 1]) {
      assert(
        !m.free(x + w * 0.25 * horizontal, y + h * 0.45 * vertical, 0),
        id,
      );
      assert(
        m.free(x + w * 0.25 * horizontal, y + vertical * (h / 2 + 24)),
        id,
      );
    }
console.log("PASS 18 chairs, within seat and beyond chair");
