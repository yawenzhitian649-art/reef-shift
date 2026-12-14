import { Room, version } from "../src/core/room.js";
import { maps, nearby } from "../src/maps/approved.js";
import assert from "node:assert/strict";
function game(mapId = 0) {
  const r = new Room(4, "p0");
  for (let i = 1; i < 4; i++) r.add(i, { name: "p" + i, v: version });
  r.mapId = mapId;
  r.command(0, { t: "start" }, 0);
  assert.equal(r.match.all().filter((p) => p.job === "impostor").length, 1);
  for (const p of r.members.values()) p.job = p.id === 3 ? "impostor" : "crew";
  return r;
}
const goto = (p, [x, y]) => Object.assign(p, { x, y });
function call(r) {
  const m = r.match.map;
  for (let i = 0; i < 360; i++) {
    const [x, y] = m.meeting,
      a = (i * Math.PI) / 180,
      v = [x + 210 * Math.cos(a), y + 210 * Math.sin(a)];
    if (m.free(...v) && nearby(m, { x: v[0], y: v[1] }).label === "緊急会議") {
      goto(r.members.get(0), v);
      r.command(0, { t: "use" }, 6000);
      break;
    }
  }
  assert.equal(r.match.phase, "meeting");
}
for (const votes of [
  [0, 0, 1, 1],
  [-1, -1, -1, 2],
  [3, 3, 3, 0],
  [0, 0, 0, -1],
]) {
  const r = game();
  call(r);
  votes.forEach((id, i) => {
    r.command(i, { t: "vote", turn: 1, id }, 6100);
    r.command(i, { t: "vote", turn: 1, id: 3 }, 6101);
  });
  if (votes[0] === 3) assert.equal(r.view(0).result.winner, "crew");
  else {
    assert.equal(r.match.phase, "field");
    assert.equal(r.match.alive().length, votes[2] === 0 ? 3 : 4);
  }
}
for (const m of maps) {
  let r = game(m.id);
  call(r);
  r.tick(97000, 0.05);
  assert.equal(r.match.phase, "field");
  const bad = r.members.get(3);
  goto(bad, m.vents[0]);
  r.command(3, { t: "use" }, 98000);
  assert.equal(bad.vent, 0);
  assert(r.view(0).list[3].hidden);
  r.command(3, { t: "vent", dir: 1 }, 98500);
  assert.equal(bad.vent, 1);
  r.command(3, { t: "use" }, 99000);
  assert.equal(bad.vent, -1);
  for (let i = 0; i < 3; i++)
    for (const pos of m.locations) {
      if (
        ["緊急会議", "移動床", "はしご"].includes(
          nearby(m, { x: pos[0], y: pos[1] }).label,
        )
      )
        continue;
      goto(r.members.get(i), pos);
      r.command(i, { t: "use" }, 100000);
    }
  assert.equal(r.view(0).result?.reason, "全タスク完了");
}
let r = game();
r.command(3, { t: "ability" }, 0);
assert.equal(r.match.alive().length, 4);
r.command(3, { t: "ability" }, 5100);
assert.equal(r.match.alive().length, 3);
r.command(3, { t: "ability" }, 5500);
assert.equal(r.match.alive().length, 3);
r.command(3, { t: "ability" }, 26000);
assert.equal(r.view(0).result.winner, "impostor");
r.command(0, { t: "return" });
assert(!r.playing);
r = game();
call(r);
r.remove(3);
assert.equal(r.view(0).result.winner, "crew");
r = game();
r.remove(1);
r.remove(2);
assert.equal(r.view(0).result.winner, "impostor");
r = game();
call(r);
for (let i of [0, 1, 3]) r.command(i, { t: "vote", id: -1, turn: 1 }, 6001);
r.remove(2);
assert.equal(r.match.phase, "field");
goto(r.members.get(1), maps[0].locations[5]);
assert.equal(r.view(0).list[1].x, 0);
console.log("match checks passed");
// A removed player cannot reveal a position or participate in discussion.
r = game();
r.command(3, { t: "ability" }, 6000);
let spectator = r.match.all().find((p) => p.out);
assert(r.view(3).list[spectator.id].hidden);
r.command(3, { t: "report" }, 6100);
r.command(spectator.id, { t: "vote", turn: 1, id: 0 }, 6200);
r.command(spectator.id, { t: "chat", turn: 1, text: "hidden" }, 6300);
assert.equal(r.view(0).meeting.chat.length, 0);
assert.equal(r.view(0).meeting.voted.length, 0);
for (const q of r.match.alive())
  r.command(q.id, { t: "vote", turn: 1, id: -1 }, 6400);
assert.equal(r.match.phase, "field");
assert.equal(r.match.bodies.length, 0);
r = game();
goto(r.members.get(0), maps[0].spawn);
r.command(0, { t: "use" }, 100);
r.command(0, { t: "use" }, 120);
assert.deepEqual(r.view(3).progress, [1, 9]);
assert.deepEqual(r.view(3).tasks, []);
assert.equal(r.view(3).list[0].job, undefined);
console.log("privacy and progress passed");
