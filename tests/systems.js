import assert from "node:assert/strict";
import { Room, version, validState } from "../src/core/room.js";
import { jobs, faults, station, available } from "../src/tasks/catalog.js";
function match(mapId, n) {
  const r = new Room(n, "星");
  for (let i = 1; i < n; i++) r.add(i, { v: version, name: "p" + i });
  r.mapId = mapId;
  Object.assign(r.options, { common: 2, short: 3, long: 3 });
  r.command(0, { t: "start" }, 0);
  const g = r.match,
    b = g.all().find((p) => p.job === "impostor"),
    crew = g.all().filter((p) => p !== b);
  assert.equal(g.all().length, n);
  for (const p of crew) {
    assert(validState(r.view(p.id)));
    assert.equal(new Set(p.order).size, 8);
    assert.deepEqual(p.order.slice(0, 2), crew[0].order.slice(0, 2));
  }
  function place(p, name) {
    const m = g.map,
      [x, y, a, c] = m.regions[m.rooms.findIndex((q) => q[4] === name)];
    for (let u = x; u < a; u += 35)
      for (let v = y; v < c; v += 35)
        if (m.free(u, v) && m.roomAt(u, v) === name) {
          p.x = u;
          p.y = v;
          return;
        }
    assert.fail(name);
  }
  return { r, g, b, crew, place };
}
for (let map = 0; map < 3; map++) {
  for (let n = 4; n <= 15; n++) {
    const { r, g, b, crew, place } = match(map, n);
    let time = 1;
    for (const p of crew)
      for (const id of p.order) {
        place(p, station(jobs[id][2], map));
        const msg = { id, t: "finish" };
        r.command(p.id, msg, time);
        assert(!p.tasks.has(id));
        r.command(p.id, { id, t: "begin" }, time);
        r.command(p.id, msg, time + 10);
        assert(!p.tasks.has(id));
        time += 6000;
        r.command(p.id, msg, time);
        r.command(p.id, msg, time);
        assert(p.tasks.has(id));
      }
    assert.equal(g.result.reason, "全タスク完了");
  }
  for (let id = 0; id < 5; id++) {
    const {
        r,
        g,
        b,
        crew: [p],
        place,
      } = match(map, 4),
      msg = { id, t: "fault" };
    r.command(p.id, msg, 1);
    assert(!g.fault);
    r.options["enable" + id] = false;
    r.command(b.id, msg, 2);
    assert(!g.fault);
    r.options["enable" + id] = true;
    r.command(b.id, msg, 3);
    if (!available[map].includes(id)) {
      assert(!g.fault);
      continue;
    }
    assert.equal(g.fault.id, id);
    if (id === 0) assert(g.sight(p) < 300);
    if (id === 1) assert.equal(r.view(p.id).order.length, 0);
    place(p, station(faults[id][1], map));
    for (const t of ["begin", "finish"])
      r.command(
        p.id,
        { id, t, stamp: 3, repair: true },
        t === "begin" ? 10 : 900,
      );
    assert(!g.fault);
    r.command(b.id, msg, 1000);
    assert(!g.fault);
    r.command(b.id, msg, 32000);
    assert(g.fault);
    r.tick(g.fault.end, 0);
    if (faults[id][2]) assert.equal(g.result.winner, "impostor");
    else assert(!g.fault);
  }
}
console.log("36 rounds, 15 map/fault combinations OK");
