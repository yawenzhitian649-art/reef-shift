import assert from "node:assert/strict";
import { Room, version, validState } from "../src/core/room.js";
import { maps } from "../src/maps/approved.js";
import { networks, destination } from "../src/maps/vents.js";
import { selected } from "../src/network/diagnostics.js";
import { listRoles } from "../src/roles/registry.js";
for (const m of maps) {
  const rings = networks[m.id];
  assert(rings.length > 1);
  assert.deepEqual(
    rings.flat().sort((a, b) => a - b),
    m.vents.map((_, i) => i),
  );
  for (const ring of rings)
    for (const i of ring)
      for (const dir of [1, -1]) {
        const j = destination(m.id, i, dir);
        assert(i !== j && ring.includes(j));
        assert.equal(destination(m.id, j, -dir), i);
      }
}
function setup(anonymous) {
  let room = new Room(8, "host");
  for (let i = 1; i < 8; i++) room.add(i, { v: version, name: "p" + i });
  const options = {
    ...room.options,
    anonymous,
    crewSight: 0.5,
    badSight: 1.75,
    calls: 2,
    delay: 10,
    discuss: 10,
    vote: 15,
    reveal: true,
    tasks: 2,
  };
  room.command(1, { t: "options", options });
  assert.equal(room.options.tasks, 3);
  room.command(0, { t: "options", options });
  room.command(0, { t: "options", options: { ...options, delay: -10 } });
  assert.equal(room.options.delay, 10);
  const rules = structuredClone(room.rules);
  rules[0] = [100, 1, 4, 200, 1, 2, 1];
  rules[2] = [100, 3, 30, 170, 0, 0, 1];
  room.command(0, { t: "rules", rules });
  room.command(0, { t: "start" }, 0);
  assert.equal(
    room.match.alive().filter((p) => p.job === "impostor").length,
    3,
  );
  assert.equal(room.view(0).progress[1], 10);
  for (let p of room.members.values()) {
    assert(validState(room.view(p.id)));
    assert.equal(
      room.view(p.id).vision,
      810 * (p.job === "impostor" ? 1.75 : 0.5),
    );
  }
  let echo = room.match.alive().find((p) => p.job === "echo");
  room.command(echo.id, { t: "ability" }, 5500);
  assert.equal(room.view(echo.id).effect, 2000);
  room.command(echo.id, { t: "ability" }, 9800);
  assert.equal(echo.uses, 1);
  const p = room.members.get(0);
  [p.x, p.y] = [2048, 1362];
  room.command(0, { t: "use" }, 9900);
  assert.equal(room.match.phase, "field");
  room.command(0, { t: "use" }, 10000);
  assert.equal(room.match.phase, "meeting");
  assert.equal(p.calls, 1);
  room.command(0, { t: "vote", id: 1, turn: 1 }, 19999);
  assert.equal(room.match.votes.size, 0);
  room.tick(20000, 0.05);
  assert.equal(room.view(0).meeting.seconds, 15);
  for (let q of room.members.values())
    room.command(q.id, { t: "vote", id: 1, turn: 1 }, 20100);
  const s = room.view(0).summary;
  assert.equal(!!s.ballots, !anonymous);
  assert(
    s.msg.includes(
      listRoles().find((r) => r.id === room.members.get(1).job).name,
    ),
  );
}
setup(true);
setup(false);
const stats = new Map([
  ["t", { type: "transport", selectedCandidatePairId: "s" }],
  ["s", { id: "s", localCandidateId: "a", remoteCandidateId: "b" }],
  ["a", { candidateType: "relay", protocol: "udp" }],
  ["b", { candidateType: "host" }],
]);
assert.match(selected(stats), /TURN/);
stats.get("a").candidateType = "host";
assert.match(selected(stats), /直接/);
console.log("settings, networks, privacy, routing passed");
