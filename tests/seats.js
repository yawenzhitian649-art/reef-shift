import assert from "node:assert/strict";
import { Seats } from "../src/core/seats.js";
import { Room, version } from "../src/core/room.js";
const r = new Room(4, "host"),
  s = new Seats(r);
const join = { t: "hello", v: version, name: "crew" };
const { key } = s.admit(1, join, 0),
  again = { ...join, resume: 1, key };
s.admit(2, join, 0);
s.admit(3, join, 0);
assert(s.admit(4, again, 1).busy);
s.lost(1, 10);
assert(s.admit(5, { ...again, key: "invalid" }, 11).error);
assert(s.admit(6, join, 12).error);
r.command(0, { t: "start" }, 15);
assert(!r.playing);
assert.equal(s.admit(7, again, 20).id, 1);
r.command(0, { t: "start" }, 25);
assert(r.playing);
const p = r.members.get(1),
  job = p.job;
Object.assign(p, {
  uses: 2,
  next: 8000,
  effectUntil: 2400,
  work: { id: 5, now: 500 },
});
p.tasks.add(3);
s.lost(7, 1000);
assert.equal(p.spent[5], 500);
assert.equal(s.admit(8, again, 1100).id, 1);
assert.deepEqual(
  [p.job, p.uses, p.next, p.effectUntil, ...p.tasks],
  [job, 2, 8000, 2400, 3],
);
assert.equal(r.members.get(1), p);
s.lost(7, 1200);
assert(!p.offline);
s.lost(8, 1300);
s.expire(16299);
assert(r.members.has(1));
assert(s.admit(9, again, 16300).error);
assert(!r.members.has(1));
r.options.reconnect = 0;
s.lost(2, 17000);
assert(!r.members.has(2));
console.log(
  "PASS seats: reject duplicates, forged and expired tickets, reserve capacity, start lock, role, cooldown, usage, duration, task checkpoint, disable",
);
