import assert from "node:assert/strict";
import { Room, version } from "../src/core/room.js";
import { Seats } from "../src/core/seats.js";
import { initPowers, eliminate, updatePowers } from "../src/roles/powers.js";
import { listRoles, lookup } from "../src/roles/registry.js";
import { deal, defaults, thirdSlots } from "../src/roles/rules.js";
const defs = listRoles(),
  rs = defaults();
assert.equal(defs.length, 41);
assert.deepEqual(
  ["crew", "impostor", "third"].map(
    (k) => defs.filter((r) => r.team === k).length,
  ),
  [15, 16, 10],
);
for (let n = 4; n <= 15; n++) {
  const a = Array.from({ length: n }, () => ({}));
  deal(a, rs);
  assert.equal(a.filter((p) => p.job === "crew").length, n - 1);
  assert.equal(thirdSlots(n, { thirdAuto: true }), Math.floor(n / 6));
  for (const [i, d] of defs.entries()) {
    assert(d.condition && d.description && d.icon);
    if (!d.optional) continue;
    assert.equal(rs[i][0], 0);
    const f = defaults();
    f[i][0] = 100;
    f[i][6] = 1;
    deal(a, f, { thirdAuto: false, thirdCount: 1 });
    assert.equal(
      a.filter((p) => p.job === d.id).length,
      d.id === "sidekick" ? 0 : 1,
      d.id,
    );
  }
}
console.log("PASS 4–15 defaults and single enabled role draws");
let r, g, p, q, a, s, key;
function setup(job, other = "crew") {
  r = new Room(8, "Sora");
  s = new Seats(r);
  for (let i = 1; i < 8; i++) {
    const admission = s.admit(i, { name: "P" + i, v: version, t: "hello" }, 0);
    if (i === 1) key = admission.key;
  }
  Object.assign(r.options, { discuss: 0, recruit: true, recruitLimit: 1 });
  r.command(0, { t: "start" }, 0);
  g = r.match;
  a = g.all();
  [p, q] = a;
  a.forEach((u, i) =>
    Object.assign(u, {
      x: p.x,
      y: p.y,
      job: i === 0 ? job : i === 1 ? other : i === 7 ? "impostor" : "crew",
    }),
  );
  initPowers(g);
  g.now = 6000;
  assert(r.view(2).list.every((v) => !("job" in v) && !("power" in v)));
}
const send = (t = "power", m = {}, now = 6000, id = 0) =>
  r.command(id, { t, turn: g.turn, target: 1, ...m }, now);
const meet = () => g.enter(p, "緊急会議");
function votes(id) {
  for (const v of g.alive()) send("vote", { id }, 6200, v.id);
}
for (const d of defs) {
  setup(d.id);
  console.log("Testing", d.id);
  switch (d.id) {
    case "crew":
    case "madmate":
      send("ability");
      assert(!q.out);
      assert.equal(g.rule(p)[4], 0);
      if (p.job === "madmate") {
        Object.assign(r.options, {
          madKnows: true,
          madKnown: true,
          madVent: true,
        });
        assert(
          r.view(0).power.canVent &&
            r.view(7).power.notes.length &&
            r.view(0).power.notes.length,
        );
        a.slice(1, 7).forEach((v) => (v.out = true));
        g.check();
        assert(g.result.winners.includes(0));
      } else {
        a[7].out = true;
        g.check();
        assert(g.result.winners.includes(0));
      }
      break;
    case "impostor":
    case "jackal":
      send("ability");
      assert(q.out);
      break;
    case "echo":
      send("ability");
      assert(r.view(0).power.pins.length);
      break;
    case "sidekick":
      setup("jackal", "scientist");
      send("power", {}, 6000, 1);
      assert(q.power.until);
      r.options.recruit = false;
      send("recruit");
      assert.equal(q.job, "scientist");
      r.options.recruit = true;
      send("recruit");
      assert.equal(q.job, "sidekick");
      assert.equal(q.power.uses, 0);
      a.slice(2, 6).forEach((x) => (x.out = true));
      g.check();
      assert(!g.result);
      a[7].out = true;
      g.check();
      assert.deepEqual(g.result.winners, [0, 1]);
      break;
    case "engineer":
      [p.x, p.y] = g.map.vents[0];
      send("use");
      assert(p.vent >= 0);
      g.now = 21000;
      updatePowers(g);
      assert.equal(p.vent, -1);
      send("use", {}, 22000);
      assert.equal(p.vent, -1);
      break;
    case "scientist":
      send();
      assert(r.view(0).power.notes[0].includes("○"));
      send();
      assert.equal(p.power.uses, 1);
      break;
    case "angel":
      send();
      assert(!q.protectedUntil);
      eliminate(g, p);
      send();
      assert(!eliminate(g, q));
      g.now += 10000;
      assert(eliminate(g, q));
      break;
    case "tracker":
      send();
      assert(r.view(0).power.pins.length);
      q.offline = true;
      assert(!r.view(0).power.pins.length);
      break;
    case "noise":
      eliminate(g, p);
      assert(r.view(1).power.pins.length);
      break;
    case "sheriff":
      send();
      assert(p.out && !q.out);
      setup("sheriff", "impostor");
      send();
      assert(q.out);
      break;
    case "detective":
      q.steps = 1;
      updatePowers(g);
      assert(r.view(0).power.pins.length);
      g.now += 9000;
      assert(!r.view(0).power.pins.length);
      break;
    case "medic":
      send();
      assert(!eliminate(g, q));
      send();
      assert(eliminate(g, q));
      break;
    case "mayor":
      meet();
      votes(1);
      assert.equal(g.summary.scores[0][1], 9);
      break;
    case "recorder":
    case "observer":
      send("power", { room: 0 });
      assert(r.view(0).power.notes.length);
      break;
    case "auditor":
      q.tasks.add(1);
      meet();
      send();
      send();
      assert.equal(p.power.meeting, 1);
      assert.match(p.power.message, /あり/);
      break;
    case "niceGuess":
    case "evilGuess":
      meet();
      send("power", { guess: "crew", turn: 0 });
      assert(!q.out);
      send("power", { guess: "crew" });
      assert(q.out);
      send("power", { guess: "crew", target: 2 });
      assert(!a[2].out);
      setup(d.id);
      meet();
      send("power", { guess: "impostor" });
      assert(p.out);
      break;
    case "morph":
      send();
      assert(p.power.sample);
      assert.equal(r.view(2).list[0].name, p.name);
    case "shape":
      send();
      assert.equal(r.view(2).list[0].name, q.name);
      break;
    case "phantom":
      send();
      assert(r.view(1).list[0].hidden);
      break;
    case "ninja":
      send();
      assert(q.out);
      break;
    case "vampire":
      send();
      assert(!q.out);
      g.now += 10000;
      updatePowers(g);
      assert(q.out);
      setup("vampire");
      send();
      meet();
      assert(!g.bites.length);
      break;
    case "cleaner":
      eliminate(g, q);
      send();
      assert(!g.bodies.length);
      break;
    case "camo":
      send();
      assert(r.view(1).list.every((v) => v.name === "匿名"));
      break;
    case "swapper":
      a[3].job = "mayor";
      meet();
      send("power", { second: 2 });
      votes(1);
      assert.equal(g.summary.expelled, 2);
      assert.equal(g.summary.scores[0][1], 9);
      break;
    case "jammer":
      q.job = "scientist";
      send();
      send("power", {}, 6000, 1);
      assert(!q.power.uses);
      break;
    case "hologram":
      send();
      assert.equal(r.view(1).power.ghosts.length, 1);
      break;
    case "teleport":
      send();
      p.x += 60;
      send();
      assert.equal(p.x, q.x);
      break;
    case "hacker":
      send("power", { door: 0 });
      assert.equal(g.fault?.door, 0);
      break;
    case "eraser":
      q.job = "medic";
      send();
      assert.equal(q.job, "crew");
      break;
    case "jester":
    case "executioner":
    case "opportunist":
      setup("jester", "executioner");
      a[2].job = "opportunist";
      q.power.mark = 0;
      meet();
      votes(0);
      assert.deepEqual(g.result.winners.sort(), [0, 1, 2]);
      break;
    case "amnesiac":
      q.job = "scientist";
      eliminate(g, q);
      send();
      assert.equal(p.job, "scientist");
      break;
    case "collector":
      for (let i = 0; i < 5; i++) {
        [p.x, p.y] = g.items[i];
        send();
      }
      assert(g.result.winners.includes(0));
      break;
    case "hunter":
      for (let i = 1; i <= 3; i++) {
        eliminate(g, a[i]);
        send("power", {}, 6000 * i);
      }
      assert(g.result.winners.includes(0));
      break;
    case "gambler":
      meet();
      g.rule(p)[12] = 3;
      for (let i = 1; i <= 3; i++) send("power", { target: i, guess: "crew" });
      assert(g.result.winners.includes(0));
      break;
    case "replica":
      q.job = "scientist";
      for (let i = 1; i <= 3; i++) {
        send("power", {}, 6000 * i);
        send("power", {}, 6000 * i);
      }
      assert(g.result.winners.includes(0));
      break;
    default:
      assert.fail(d.id);
  }
}
setup("crew", "scientist");
send("power", {}, 6000, 1);
s.lost(1, 6100);
assert.equal(
  s.admit(10, { t: "hello", v: version, name: "P1", resume: 1, key }, 6200).id,
  1,
);
assert.equal(q.power.ready, 36000);
assert.equal(q.power.uses, 1);
assert.equal(q.power.until, 16000);
setup("jester");
g.rule(p)[11] = 0;
meet();
votes(0);
assert(!g.result && g.earned.has(0));
a[7].out = true;
g.check();
assert(g.result.winners.includes(0));
send("return", {}, 10000);
send("start", {}, 11000);
assert(!r.match.earned.size && r.match.all().every((v) => v.power.uses === 0));
console.log(
  "PASS all 41 roles, conflicts, sharing, disconnect, resume and rematch",
);
setup("madmate");
assert(!r.view(0).power.canVent && !r.view(0).order.length);
r.options.madTasks = true;
assert(r.view(0).order.length);
p.tasks = new Set(p.order);
assert.match(r.view(0).power.notes[0], /協力先/);
assert(!r.view(2).power.notes.length);
send("fault", { id: 4, door: 0 }, 6000, 7);
assert(g.fault);
const repair = { id: 4, repair: true, stamp: g.fault.stamp };
send("begin", repair);
assert(!p.work);
r.options.madRepair = true;
send("begin", repair);
assert(p.work);
send("finish", repair, 6400);
assert(!g.fault);
setup("medic");
q.offline = true;
send();
assert.equal(p.power.uses, 0);
q.offline = false;
q.x += 900;
send();
assert(!q.shield);
q.x = p.x;
g.rule(p)[8] = 3;
send();
assert(!q.shield);
setup("evilGuess");
meet();
g.rule(p)[9] = 0;
send("power", { guess: "crew" });
assert(!q.out);
setup("executioner");
p.power.mark = 1;
eliminate(g, q);
updatePowers(g);
assert.notEqual(p.power.mark, 1);
setup("vampire", "medic");
send("power", { target: 2 });
send("power", { target: 2 }, 7000, 1);
g.now = 16000;
updatePowers(g);
assert(!a[2].out && !a[2].shield);
setup("replica", "jackal");
send();
assert(!p.power.copy && !p.power.score);
setup("shape", "camo");
send();
send("power", {}, 6000, 1);
assert.equal(r.view(3).list[0].name, "匿名");
g.now = 16001;
assert.equal(r.view(3).list[0].name, q.name);
setup("collector");
g.rule(p)[7] = 1;
g.rule(p)[11] = 0;
[p.x, p.y] = g.items[0];
send();
assert(p.out && g.earned.has(0) && !g.result);
console.log(
  "PASS madmate permissions, forged meeting, range, target filters, mark reassignment, shield vs delay, copy deny, appearance priority, continue after goal",
);
