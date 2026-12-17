import assert from "node:assert/strict";
import { Room, version } from "../src/core/room.js";
import { Seats } from "../src/core/seats.js";
import {
  initPowers,
  eliminate,
  updatePowers,
  replace,
} from "../src/roles/powers.js";
import { listRoles, lookup } from "../src/roles/registry.js";
let r, g, p, q, a, s, key;
function setup(job, other = "crew") {
  r = new Room(12, "Sora");
  s = new Seats(r);
  for (let i = 1; i < 12; i++) {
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
      job: i === 0 ? job : i === 1 ? other : i === 11 ? "impostor" : "crew",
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
import fs from "node:fs";
const rows = [
  "先行,後行,先行操作,後行操作,先行使用数,後行使用数,会議,接続復帰,判定",
];
const roles = listRoles();
function act(i, conference) {
  const u = a[i],
    k = u.job,
    d = lookup(k),
    onMeet = ["meeting", "swap", "guess"].includes(d.mode);
  if (conference !== onMeet) return "";
  const target = 1 - i;
  const go = (m) =>
    send(
      "power",
      { target, second: 3, guess: a[target].job, room: 0, door: 0, ...m },
      conference ? 7100 : 6000,
      i,
    );
  if (k === "angel") eliminate(g, u);
  if (["hunter", "amnesiac", "cleaner"].includes(k)) eliminate(g, a[4]);
  if (k === "collector") [u.x, u.y] = g.items[0];
  if (k === "engineer") {
    [u.x, u.y] = g.map.vents[0];
    send("use", {}, 6000, i);
    return "ベント";
  }
  if (["impostor", "echo", "jackal"].includes(k)) {
    send("ability", {}, 6000, i);
    return d.ability;
  }
  if (!d.mode || d.mode === "passive") {
    updatePowers(g);
    return "常時・基本";
  }
  go();
  if (["morph", "teleport", "replica"].includes(k)) go({ target: 3 });
  return d.skill;
}
for (const x of roles)
  for (const y of roles) {
    setup(x.id, y.id);
    const first = act(0, false),
      second = act(1, false);
    const state = [
      q.job,
      q.power.uses,
      q.power.ready,
      q.power.until,
      q.uses,
      q.next,
      q.out,
      q.power.score,
    ];
    s.lost(1, 6100);
    send("power", {}, 6110, 1);
    assert.equal(
      s.admit(21, { t: "hello", name: "P1", resume: 1, key, v: version }, 6200)
        .id,
      1,
    );
    assert.deepEqual(
      [
        q.job,
        q.power.uses,
        q.power.ready,
        q.power.until,
        q.uses,
        q.next,
        q.out,
        q.power.score,
      ],
      state,
    );
    if (!g.result) g.enter(a[2], "緊急会議");
    assert(
      !g.bites.length && a.every((v) => v.power.until === 0),
      [x.id, y.id, g.phase].join(),
    );
    const f = act(0, true),
      h = act(1, true);
    for (const u of a) {
      const view = r.view(u.id);
      assert(lookup(view.job) && view.job === u.job);
      assert(view.list.every((v) => !("job" in v) && !("power" in v)));
      assert(
        u.power.uses >= 0 && (!g.rule(u)[4] || u.power.uses <= g.rule(u)[4]),
      );
    }
    for (const v of g.alive()) send("vote", { id: -1 }, 7300, v.id);
    assert(g.phase !== "meeting");
    rows.push(
      [
        x.name,
        y.name,
        first || f,
        second || h,
        p.power.uses + p.uses,
        q.power.uses + q.uses,
        "PASS",
        "PASS",
        "PASS",
      ].join(","),
    );
  }
fs.writeFileSync("../review16/Pairs-016.csv", "\ufeff" + rows.join("\r\n"));
console.log(
  rows.length - 1,
  "ordered pairs incl. self, host actions, recovery, meeting, vote, privacy PASS",
);
for (const defense of ["medic", "angel"])
  for (const attacker of [
    "impostor",
    "ninja",
    "vampire",
    "jackal",
    "sheriff",
  ]) {
    setup(defense, attacker);
    if (defense === "angel") eliminate(g, p);
    if (attacker === "sheriff") a[2].job = "impostor";
    send("power", { target: 2 });
    if (["impostor", "jackal"].includes(attacker)) {
      p.x += 500;
      send("ability", {}, 6000, 1);
    } else send("power", { target: 2 }, 6000, 1);
    g.now = 16000;
    updatePowers(g);
    assert.equal(a[2].out, attacker === "vampire" && defense === "angel");
    assert(q.uses + q.power.uses === 1);
  }
console.log("PASS 10 protection cases, delayed hit at exact expiry");
for (const d of roles) {
  setup("replica", d.id);
  send();
  const supported = [
    "scientist",
    "tracker",
    "observer",
    "recorder",
    "phantom",
    "hologram",
    "jammer",
    "camo",
    "medic",
    "shape",
  ].includes(d.id);
  assert.equal(!!p.power.copy, supported);
  if (supported) {
    send("power", { room: 0, target: 2 });
    assert.equal(p.power.score, 1);
  }
}
for (const k of ["morph", "shape", "phantom", "camo"]) {
  setup("tracker", k);
  send();
  send("power", { target: 2 }, 6000, 1);
  if (k === "morph") send("power", {}, 6000, 1);
  assert.equal(r.view(0).power.pins[0][0], q.x);
  assert.equal(!!r.view(0).list[1].hidden, k === "phantom");
}
setup("jackal", "medic");
a[2].job = "niceGuess";
a[3].job = "amnesiac";
send("recruit");
eliminate(g, q);
send("power", {}, 6000, 3);
assert.equal(a[3].job, "sidekick");
meet();
send("power", { target: 3, guess: "sidekick" }, 7100, 2);
assert(a[3].out);
console.log(
  "PASS copy whitelist 41, tracking 4, conversion → inheritance → guess",
);
for (let imp = 0; imp < 4; imp++)
  for (let jack = 0; jack < 3; jack++)
    for (let side = 0; side < 3; side++)
      for (let mad = 0; mad < 3; mad++) {
        const cast = [
          "crew",
          ...Array(imp).fill("impostor"),
          ...Array(jack).fill("jackal"),
          ...Array(side).fill("sidekick"),
          ...Array(mad).fill("madmate"),
        ];
        if (cast.length > 8) continue;
        setup("crew");
        g.opt.thirdPromotion = false;
        a.forEach((v, i) => {
          v.job = cast[i] || "crew";
          v.out = i >= cast.length;
        });
        g.check();
        const expected =
          imp && jack
            ? undefined
            : imp
              ? imp * 2 >= cast.length
                ? "impostor"
                : undefined
              : jack
                ? (jack + side) * 2 >= cast.length
                  ? "third"
                  : undefined
                : "crew";
        assert.equal(g.result?.winner, expected, cast.join());
        if (expected)
          for (const v of a.slice(0, cast.length))
            assert.equal(
              g.result.winners.includes(v.id),
              lookup(v.job).team === expected,
            );
      }
console.log("PASS parity grid, madmate, inactive sidekick, hostile survival");
for (const job of ["phantom", "shape", "morph", "camo"]) {
  setup("echo", job);
  send("power", { target: 3 }, 6000, 1);
  if (job === "morph") send("power", {}, 6000, 1);
  send("ability");
  assert.equal(r.view(0).power.pins.length, 11);
  meet();
  assert.equal(q.power.until, 0);
}
setup("phantom", "camo");
send();
send("power", {}, 6000, 1);
assert(r.view(3).list[0].hidden && r.view(3).list[0].name === "匿名");
g.now = 14000;
assert(!r.view(3).list[0].hidden && r.view(3).list[0].name === "匿名");
setup("medic", "eraser");
a[2].job = "evilGuess";
send("power", { target: 0 }, 6000, 1);
assert.equal(p.job, "crew");
meet();
send("power", { target: 0, guess: "medic" }, 7000, 2);
assert(a[2].out && !p.out);
setup("swapper", "mayor");
meet();
send("power", { target: 2, second: 3 });
eliminate(g, a[3], false);
votes(2);
assert.equal(g.summary.expelled, 2);
assert.equal(g.summary.scores[0][1], 12);
setup("jackal", "sidekick");
a.slice(4).forEach((v) => (v.out = true));
a[2].job = "jester";
a[3].job = "opportunist";
meet();
votes(2);
assert.deepEqual(g.result.winners.sort(), [0, 1, 2, 3]);
assert.equal(g.result.winner, "third");
setup("impostor", "jackal");
a.slice(2).forEach((v) => (v.out = true));
g.check();
assert(!g.result);
g.failure = "酸素異常";
g.check();
assert.equal(g.result.winner, "impostor");
setup("jackal", "impostor");
for (const v of a) if (lookup(v.job).tasks) v.tasks = new Set(v.order);
g.check();
assert.equal(g.result.winner, "crew");
setup("jackal", "impostor");
a.slice(2).forEach((v) => (v.out = true));
s.lost(1, 6000);
g.check();
assert(!g.result);
s.expire(60000);
assert.equal(g.result.winner, "third");
console.log(
  "PASS sonar, visibility expiry, obsolete guess, stale swap, simultaneous four winners, critical fault, tasks, grace timeout",
);
setup("jackal");
assert.equal(g.opt.thirdPromotion, true);
replace(g, a[3], "sidekick");
replace(g, a[1], "sidekick");
replace(g, a[4], "jackal");
g.recruited = 1;
eliminate(g, p);
g.check();
assert.equal(a[3].job, "sidekick");
eliminate(g, a[4]);
g.check();
assert.equal(a[3].job, "jackal");
assert.equal(q.job, "sidekick");
assert.equal(a[3].next, g.now + 25000);
assert.equal(g.recruited, 1);
assert.equal(a[3].uses, 0);
send("ability", {}, 6100, 3);
assert.equal(a[3].uses, 0);
meet();
votes(3);
assert.equal(q.job, "jackal");
setup("jackal", "sidekick");
g.opt.thirdPromotion = false;
eliminate(g, p);
g.check();
assert.equal(q.job, "sidekick");
setup("sidekick", "jackal");
s.lost(1, 6000);
g.check();
assert.equal(p.job, "sidekick");
s.expire(65000);
assert.equal(p.job, "jackal");
setup("jackal", "sidekick");
s.lost(1, 6000);
eliminate(g, p);
g.check();
assert.equal(
  s.admit(24, { t: "hello", name: "P1", resume: 1, key, v: version }, 6200).id,
  1,
);
assert.equal(q.job, "jackal");
assert.equal(r.view(1).wait, 25);
console.log(
  "PASS default on, succession order, multiple leaders, limit retention, cooldown, vote, disabled, grace, recovery",
);
