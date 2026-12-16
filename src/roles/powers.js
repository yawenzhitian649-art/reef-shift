import { lookup, listRoles } from "./registry.js";
import { pause, operate, clearFault } from "../tasks/catalog.js";
import { devices } from "../maps/equipment.js";
const role = (p) => lookup(p.job);
const rule = (g, id) => g.room.rules[listRoles().findIndex((r) => r.id === id)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const meetingModes = ["meeting", "guess", "swap"];
const copyable = [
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
];
const reset = () => ({
  uses: 0,
  ready: 0,
  until: 0,
  score: 0,
  found: new Set(),
  meeting: 0,
});
export function initPowers(g) {
  g.events = [];
  g.succession = 0;
  g.traces = [];
  g.alarms = [];
  g.bites = [];
  g.swaps = [];
  g.lastTrail = -1e6;
  g.items = [...devices[g.map.id], ...g.map.locations].slice(0, 15);
  for (const p of g.all()) {
    p.power = reset();
    p.rank = p.job === "sidekick" ? ++g.succession : 0;
    p.wave = null;
    p.shield = false;
    p.protectedUntil = 0;
    p.jammed = 0;
    p.roomName = null;
    if (p.job === "executioner") chooseMark(g, p);
  }
}
function chooseMark(g, p) {
  const targets = g.alive().filter((x) => x !== p && !x.offline);
  p.power.mark = targets[Math.floor(Math.random() * targets.length)]?.id;
}
export function replace(g, q, id) {
  const before = role(q);
  pause(q, g.now);
  g.helpers?.delete(q.id);
  Object.assign(q, {
    job: id,
    rank: id === "sidekick" ? ++g.succession : 0,
    power: reset(),
    next: g.now + 5000,
    uses: 0,
    wave: null,
    effectUntil: 0,
    vent: -1,
  });
  if (!role(q).tasks && !(id === "madmate" && g.opt.madTasks)) {
    q.tasks.clear();
    q.spent = {};
  }
  if (id === "executioner") chooseMark(g, q);
  if (before.team !== role(q).team) g.earned.delete(q.id);
}
export const canVent = (g, p) =>
  role(p).sabotage ||
  p.job === "engineer" ||
  (p.job === "madmate" && g.opt.madVent);
export const jammed = (g, p) => p.jammed > g.now && role(p).team === "crew";
export function allowed(g, p, q) {
  const mask = g.rule(p)[8] || 0;
  return (
    mask === 0 ||
    (mask === 1 && role(p).team !== role(q).team) ||
    (mask === 2 && role(q).team === "crew") ||
    (mask === 3 && role(q).team === "impostor")
  );
}
export function eliminate(g, q, body = true, shield = true) {
  if (!q || q.out) return false;
  if (shield && q.protectedUntil > g.now) return false;
  if (shield && q.shield) {
    q.shield = false;
    return false;
  }
  q.out = true;
  q.ride = null;
  q.vent = -1;
  pause(q, g.now);
  q.power.until = 0;
  if (body) {
    g.bodies.push({ x: q.x, y: q.y, id: q.id, color: q.color });
    if (q.job === "noise" && !jammed(g, q))
      g.alarms.push({ x: q.x, y: q.y, until: g.now + 1000 * g.rule(q)[5] });
  }
  return true;
}
export function enterMeeting(g) {
  g.swaps = [];
  g.bites = [];
  g.alarms = [];
  for (const p of g.all()) {
    const x = p.power;
    x.meeting = 0;
    x.until = 0;
    x.message = "";
    x.sample = null;
    x.anchor = null;
    x.copy = null;
    p.protectedUntil = 0;
    p.jammed = 0;
  }
}
export function updatePowers(g) {
  if (g.phase !== "field" || g.stage()) return;
  const now = g.now;
  const sample = now - g.lastTrail >= 500;
  if (sample) g.lastTrail = now;
  for (const p of g.all()) {
    if (p.job === "engineer" && p.vent >= 0 && now >= p.power.until)
      p.vent = -1;
    if (
      p.job === "executioner" &&
      (!g.room.members.has(p.power.mark) ||
        g.room.members.get(p.power.mark).out) &&
      !g.earned.has(p.id)
    )
      chooseMark(g, p);
    if (p.out || p.offline) continue;
    const room = g.map.roomAt(p.x, p.y);
    if (p.roomName !== room) {
      if (p.roomName)
        g.events.unshift({ id: p.id, room: p.roomName, kind: "退室" });
      g.events.unshift({ id: p.id, room, kind: "入室" });
      p.roomName = room;
    }
    if (sample && p.vent < 0 && p.steps !== p.prevSteps) {
      g.traces.push({ x: p.x, y: p.y, t: now, id: p.id, color: p.color });
      p.prevSteps = p.steps;
    }
  }
  g.events.length = Math.min(g.events.length, 300);
  if (sample) g.traces = g.traces.filter((t) => now - t.t < 180000);
  g.alarms = g.alarms.filter((a) => a.until > now);
  const due = g.bites.filter((a) => a.at <= now);
  g.bites = g.bites.filter((a) => a.at > now);
  for (const { id } of due) eliminate(g, g.room.members.get(id));
  if (due.length) g.check();
}
function available(g, p) {
  const x = p.power,
    r = g.rule(p);
  return (
    !p.offline &&
    !p.ride &&
    p.vent < 0 &&
    g.now >= x.ready &&
    (!r[4] || x.uses < r[4]) &&
    !jammed(g, p) &&
    !g.earned.has(p.id)
  );
}
export function engineer(g, p) {
  if (!available(g, p)) return false;
  p.power.ready = g.now + 1000 * g.rule(p)[2];
  p.power.until = g.now + 1000 * g.rule(p)[5];
  p.power.uses++;
  return true;
}
export function perform(g, p, m) {
  const now = g.now,
    x = p.power,
    r = g.rule(p),
    meeting = g.phase === "meeting";
  if (
    (m.turn !== undefined && m.turn !== g.turn) ||
    !available(g, p) ||
    p.out !== (p.job === "angel") ||
    g.stage() ||
    (!meeting && g.phase !== "field")
  )
    return;
  const copied = p.job === "replica" && x.copy && now < x.copyEnd;
  const id = copied ? x.copy : p.job,
    def = lookup(id),
    mode = def.mode;
  if (
    !mode ||
    mode === "passive" ||
    mode === "vent" ||
    meeting !== meetingModes.includes(mode)
  )
    return;
  if (
    meeting &&
    (m.turn !== g.turn || now >= g.until || !r[9] || x.meeting >= (r[12] || 1))
  )
    return;
  const q = g.room.members.get(m.target),
    z = g.room.members.get(m.second);
  const target = (a) =>
    a && a !== p && !a.out && !a.offline && allowed(g, p, a);
  const range = copied ? rule(g, id)[3] : r[3],
    duration = (copied ? rule(g, id)[5] : r[5]) * 1000;
  if (
    ["meeting", "swap", "guess", "near", "remote"].includes(mode) &&
    !(id === "morph" && x.sample)
  ) {
    if (!target(q)) return;
    if (mode === "near" && (q.ride || q.vent >= 0 || !g.see(p, q, range)))
      return;
  }
  if (mode === "room" && (!Number.isInteger(m.room) || !g.map.rooms[m.room]))
    return;
  const body =
    mode === "body" &&
    g.bodies
      .filter((b) => g.see(p, b, range))
      .sort((a, b) => dist(p, a) - dist(p, b))[0];
  const msg = (t) => {
    x.message = t;
    x.display = now + 5500;
  };
  const spot = { x: p.x, y: p.y };
  switch (id) {
    case "angel":
      q.protectedUntil = now + duration;
      break;
    case "scientist":
    case "phantom":
    case "camo":
      break;
    case "tracker":
      x.track = q.id;
      break;
    case "medic":
      if (q.shield) return;
      q.shield = true;
      break;
    case "sheriff":
      if (role(q).team === "impostor" || role(q).countAs === "pack")
        eliminate(g, q);
      else if (r[10]) eliminate(g, p, true, false);
      else msg("誤認・対象は無事");
      break;
    case "observer":
      x.room = g.map.rooms[m.room][4];
      break;
    case "recorder":
      msg(
        g.events
          .filter((e) => e.room === g.map.rooms[m.room][4])
          .slice(0, r[7] || 5)
          .map((e) => "#" + e.id + e.kind)
          .join(" ") || "履歴なし",
      );
      break;
    case "auditor":
      msg(q.name + "　実績" + (q.tasks.size ? "あり" : "なし"));
      break;
    case "niceGuess":
    case "evilGuess":
    case "gambler": {
      if (!lookup(m.guess)) return;
      const correct = q.job === m.guess;
      if (id === "gambler") {
        if (correct) x.score++;
        msg(correct ? "正解" : "不正解");
      }
      if (correct && id !== "gambler") eliminate(g, q, false, false);
      if (!correct && r[10]) eliminate(g, p, false, false);
      break;
    }
    case "swapper":
      if (!target(z) || q === z) return;
      g.swaps.push([q.id, z.id]);
      break;
    case "morph":
      if (!x.sample) {
        x.sample = { name: q.name, color: q.color };
        msg("採取済み・再操作で変身");
        return;
      }
      x.mask = x.sample;
      x.sample = null;
      break;
    case "shape":
      x.mask = { name: q.name, color: q.color };
      break;
    case "ninja":
    case "vampire":
      if (role(q).countAs === "impostor" || p.next > now) return;
      if (id === "ninja") eliminate(g, q);
      else g.bites.push({ at: now + duration, id: q.id });
      p.next = now + 1000 * rule(g, "impostor")[2];
      break;
    case "cleaner":
      if (!body) return;
      g.bodies.splice(g.bodies.indexOf(body), 1);
      break;
    case "jammer":
      for (const a of g.alive())
        if (
          role(a).team === "crew" &&
          dist(p, a) <= range &&
          allowed(g, p, a)
        ) {
          a.jammed = Math.max(a.jammed, now + duration);
          a.power.until = 0;
          a.effectUntil = 0;
        }
      break;
    case "hologram":
      x.decoy = spot;
      break;
    case "teleport":
      if (!x.anchor) {
        x.anchor = spot;
        msg("地点記録・再操作で帰還");
        return;
      }
      if (!g.map.free(x.anchor.x, x.anchor.y)) return;
      Object.assign(p, x.anchor);
      x.anchor = null;
      break;
    case "hacker":
      if (!Number.isInteger(m.door) || m.door < 0 || m.door > 4) return;
      if (g.fault?.id === 4 && g.fault.door === m.door) clearFault(g);
      else {
        if (g.fault) return;
        operate(
          g,
          p,
          { t: "fault", id: m.door === 4 ? 0 : 4, door: m.door },
          true,
        );
        if (!g.fault) return;
      }
      break;
    case "eraser":
      replace(g, q, role(q).slot === "impostor" ? "impostor" : "crew");
      break;
    case "amnesiac": {
      const dead = body && g.room.members.get(body.id);
      if (!dead || dead.job === "amnesiac") return;
      replace(g, p, dead.job);
      g.check();
      return;
    }
    case "collector": {
      const j = g.items.findIndex(
        ([a, b], i) => !x.found.has(i) && g.see(p, { x: a, y: b }, range),
      );
      if (j < 0) return;
      x.found.add(j);
      x.score = x.found.size;
      break;
    }
    case "hunter": {
      const ghost = g
        .all()
        .find(
          (a) =>
            a !== p &&
            a.out &&
            !a.offline &&
            !x.found.has(a.id) &&
            g.see(p, a, range),
        );
      if (!ghost) return;
      x.found.add(ghost.id);
      x.score = x.found.size;
      break;
    }
    case "replica":
      if (!copyable.includes(q.job)) {
        msg("コピー対象外");
        return;
      }
      x.copy = q.job;
      x.copyEnd = now + duration;
      msg("コピー完了 " + role(q).skill);
      return;
    default:
      return;
  }
  if (copied) {
    x.copy = null;
    x.score++;
  }
  x.uses++;
  if (meeting) x.meeting++;
  x.active = id;
  x.until = now + duration;
  x.ready = now + 1000 * r[2];
  g.check();
  if (meeting) g.tally();
}
export function award(g, expelled) {
  if (g.opt.thirdPromotion && !g.alive().some((p) => p.job === "jackal")) {
    const successor = g
      .alive()
      .filter((p) => p.job === "sidekick" && !g.earned.has(p.id))
      .sort((a, b) => a.rank - b.rank || a.id - b.id)[0];
    if (successor) {
      replace(g, successor, "jackal");
      successor.next = g.now + 1000 * g.rule(successor)[2];
      successor.power.promotionReady = successor.next;
      successor.power.message = "ジャッカルに昇格";
      successor.power.display = g.now + 6000;
    }
  }
  const live = g.alive(),
    pack = live.filter((q) => role(q).countAs === "pack");
  const majority =
    pack.some((p) => p.job === "jackal") &&
    !live.some((p) => role(p).countAs === "impostor") &&
    pack.length * 2 >= live.length;
  let finish = false;
  for (const p of g.all()) {
    if (g.earned.has(p.id)) continue;
    const x = p.power,
      r = g.rule(p);
    let success = majority && role(p).countAs === "pack";
    if (p.job === "jester") success = p.id === expelled;
    if (p.job === "executioner")
      success = expelled != null && x.mark === expelled;
    if (["collector", "hunter", "gambler", "replica"].includes(p.job))
      success = x.score >= (r[7] || role(p).goal);
    if (!success) continue;
    g.earned.add(p.id);
    if (r[11]) finish = true;
  }
  if (!finish)
    for (const p of g.all())
      if (g.earned.has(p.id) && !p.out) {
        p.out = true;
        p.ride = null;
        p.vent = -1;
        pause(p, g.now);
      }
  return finish;
}
export function disguise(g, u) {
  const active = (p, k) => p.power?.active === k && p.power.until > g.now;
  if (g.all().some((p) => active(p, "camo"))) return { name: "匿名", color: 0 };
  if (active(u, "shape") || active(u, "morph")) return u.power.mask;
  return null;
}
export function info(g, p) {
  const x = p.power,
    r = g.rule(p),
    now = g.now,
    active = x.until > now,
    field = g.phase === "field";
  const notes = [],
    pins = [],
    ghosts = [];
  const add = (t) => notes.push(t);
  if (x.display > now && x.message) add(x.message);
  if (jammed(g, p)) add("能力停止中");
  if (p.shield || p.protectedUntil > now) add("保護中");
  if (
    p.job === "madmate" &&
    (g.opt.madKnows ||
      (g.opt.madTasks && p.order.length && p.tasks.size === p.order.length))
  )
    add(
      "協力先 " +
        g
          .all()
          .filter((a) => role(a).sabotage)
          .map((a) => a.name)
          .join("・"),
    );
  if (role(p).sabotage && g.opt.madKnown)
    add(
      "協力者 " +
        g
          .all()
          .filter((a) => a.job === "madmate")
          .map((a) => a.name)
          .join("・"),
    );
  if (p.job === "executioner")
    add("追放目標 " + (g.room.members.get(x.mark)?.name || "なし"));
  if (p.job === "replica" && x.copy && now < x.copyEnd)
    add("複製 " + lookup(x.copy).skill);
  if (p.job === "collector" && field)
    g.items.forEach(([a, b], i) => {
      if (!x.found.has(i)) pins.push([a, b, "◆"]);
    });
  if (role(p).team === "third" && r[7]) add("達成 " + x.score + "/" + r[7]);
  if (field && p.job === "echo" && p.effectUntil > now)
    for (const q of g.alive())
      if (q !== p && !q.offline && q.vent < 0 && dist(p.wave, q) <= r[3])
        pins.push([q.x, q.y, "◎"]);
  if (field && active) {
    if (x.active === "scientist")
      add(
        g
          .all()
          .map((a) => a.name + (a.out ? "×" : "○"))
          .join(" "),
      );
    if (x.active === "tracker") {
      const q = g.room.members.get(x.track);
      if (q && !q.out && !q.offline) {
        add(
          q.name +
            " " +
            g.map.roomAt(q.x, q.y) +
            " " +
            Math.round(q.x) +
            "," +
            Math.round(q.y),
        );
        pins.push([q.x, q.y, "◎"]);
      } else add("追跡終了");
    }
    if (x.active === "observer")
      add(
        x.room +
          " " +
          g.alive().filter((q) => g.map.roomAt(q.x, q.y) === x.room).length +
          "人",
      );
  }
  if (field && p.job === "detective" && !jammed(g, p))
    for (const t of g.traces
      .filter(
        (a) => a.id !== p.id && now - a.t < r[5] * 1000 && g.see(p, a, r[3]),
      )
      .slice(-48))
      pins.push([Math.round(t.x), Math.round(t.y), "•"]);
  if (field)
    for (const a of g.alarms) {
      pins.push([a.x, a.y, "！"]);
      add("警報 " + g.map.roomAt(a.x, a.y));
    }
  if (field)
    for (const q of g.alive())
      if (
        q.power.active === "hologram" &&
        q.power.until > now &&
        g.see(p, q.power.decoy)
      )
        ghosts.push({
          ...q.power.decoy,
          ...(disguise(g, q) || { name: q.name, color: q.color }),
        });
  return {
    notes,
    pins,
    ghosts,
    ready: Math.ceil(Math.max(0, x.ready - now) / 1000),
    uses: x.uses,
    meeting: x.meeting,
    disabled: !available(g, p),
    saved: !!(x.anchor || x.sample),
    copy: x.copyEnd > now ? x.copy : null,
    canVent: canVent(g, p),
    canTask:
      role(p).tasks ||
      (p.job === "madmate" && (g.opt.madTasks || g.opt.madRepair)),
  };
}
