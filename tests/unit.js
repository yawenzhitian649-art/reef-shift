import assert from "node:assert/strict";
import { move, spawn } from "../src/player/move.js";
import { bay } from "../src/maps/bay.js";
import { activate, lookup, register } from "../src/roles/registry.js";
const p = spawn(bay, "a");
for (let i = 0; i < 200; i++) move(p, bay, [1, 0], 0.05);
assert(p.x <= 1212 && p.x > 1200);
p.y = 360;
for (let i = 0; i < 200; i++) move(p, bay, [1, 0], 0.05);
assert.equal(p.x, 1417);
assert(activate(p, 0) && !activate(p, 1) && activate(p, 1.5));
assert.throws(() => register(lookup("echo")));
lookup("echo").onEvent(p, "leave");
assert(!activate(p, 4));
import { Room, version, validState } from "../src/core/room.js";
import { ship } from "../src/maps/ship.js";
const room = new Room(15, "host");
assert.match(room.add(1, { v: "old", name: "guest" }), /バージョン/);
assert.match(room.add(1, { v: version, name: " " }), /不正/);
room.command(0, { t: "start" });
assert(!room.playing);
for (let i = 1; i < 15; i++)
  assert.equal(room.add(i, { v: version, name: "guest" + i }), undefined);
assert.match(room.add(15, { v: version, name: "guest" }), /満員/);
room.command(1, { t: "start" });
room.command(1, { t: "speed", speed: 1.5 });
room.command(1, { t: "color", color: 0 });
assert(!room.playing && room.speed === 1 && room.members.get(1).color === 1);
room.command(0, { t: "start" });
assert(room.playing && validState(room.snapshot()));
assert(!JSON.stringify(room.snapshot()).includes("role"));
for (const p of room.members.values())
  assert(
    !ship.walls.some(
      ([x, y, w, h]) =>
        p.x > x - 23 && p.x < x + w + 23 && p.y > y - 23 && p.y < y + h + 23,
    ),
  );
for (let i = 0; i < 1200; i++) {
  for (let id = 0; id < 15; id++)
    room.command(
      id,
      { t: "move", seq: i, x: Math.sin(i * 0.1), y: Math.cos(i * 0.1) },
      i * 50,
    );
  room.tick(i * 50, 0.05);
  if (!(i % 2)) assert(validState(room.snapshot()));
}
room.command(1, { t: "move", x: Infinity, y: 0, seq: 1200 });
room.command(1, { t: "move", x: 0, y: 0, seq: 99 });
assert.equal(room.members.get(1).seq, 1199);
assert.equal(lookup("impostor").team, "impostor");
assert.equal(lookup("crew").team, "crew");
