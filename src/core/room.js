import { doors, crosses } from "../maps/equipment.js";
import { validOptions, defaultOptions } from "./options.js";
import { lookup } from "../roles/registry.js";
import { Match } from "./match.js";
import { maps, nearby } from "../maps/approved.js";
import { defaults, validRules, deal } from "../roles/rules.js";
import { spawn, move } from "../player/move.js";
import { world } from "../maps/ship.js";
export const version = "orbit-017";
export const colors = [
  "#ff6656",
  "#40cef6",
  "#ffc643",
  "#77e6a6",
  "#bc8aff",
  "#ff90ca",
  "#e5f5ff",
  "#708aff",
  "#ff943e",
  "#93bf40",
  "#24aa9e",
  "#a37868",
  "#b43f68",
  "#8593ad",
  "#e0f643",
];
export const validName = (n) =>
  typeof n === "string" &&
  n.trim() &&
  n.length <= 10 &&
  !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(n);
const colorOK = (n) => Number.isInteger(n) && !!colors[n];
export function validState(s) {
  if (s?.job !== undefined && !lookup(s.job)) return false;
  if (
    s?.playing &&
    (!["field", "meeting", "end"].includes(s.phase) ||
      (s.stage != null &&
        !["launch", "role", "report", "emergency", "tally", "eject"].includes(
          s.stage,
        )) ||
      ((s.stage || s.phase !== "field") &&
        (!Array.isArray(s.roster) ||
          s.roster.length > 15 ||
          s.roster.some(
            (q) =>
              !Number.isInteger(q?.id) ||
              !validName(q.name) ||
              !colorOK(q.color),
          ))) ||
      (["report", "emergency"].includes(s.stage) && s.phase !== "meeting") ||
      (["tally", "eject"].includes(s.stage) &&
        (!Array.isArray(s.summary?.scores) ||
          s.summary.scores.length > 16 ||
          s.summary.scores.some(
            (row) =>
              !Array.isArray(row) ||
              !Number.isInteger(row[1]) ||
              row[1] < 0 ||
              row[1] > 225,
          ))) ||
      !Array.isArray(s.bodies) ||
      s.bodies.length > 15 ||
      s.bodies.some(
        (b) => !b || !colorOK(b.color) || ![b.x, b.y].every(Number.isFinite),
      ) ||
      !Array.isArray(s.tasks) ||
      !Array.isArray(s.progress) ||
      s.progress.length !== 2 ||
      (s.phase === "meeting" &&
        (!Array.isArray(s.meeting?.chat) ||
          !Array.isArray(s.meeting?.voted) ||
          s.meeting.chat.some(
            (q) =>
              !Array.isArray(q) || q.length !== 3 || typeof q[2] !== "string",
          ))) ||
      (s.phase === "end" &&
        (!Array.isArray(s.result?.cast) ||
          !Array.isArray(s.result?.winners) ||
          s.result.cast.some((q) => !Array.isArray(q) || !lookup(q[1]))))) &&
    s?.job !== undefined
  )
    return false;
  return (
    s?.v === version &&
    [0, 1, 2].includes(s.mapId) &&
    validOptions(s.options) &&
    validRules(s.rules) &&
    typeof s.playing === "boolean" &&
    [0.75, 1, 1.25, 1.5].includes(s.speed) &&
    Number.isInteger(s.limit) &&
    s.limit >= 4 &&
    s.limit <= 15 &&
    Array.isArray(s.list) &&
    s.list.length > 0 &&
    s.list.length <= s.limit &&
    s.list.every(
      (p) =>
        p &&
        Number.isInteger(p.id) &&
        validName(p.name) &&
        colorOK(p.color) &&
        [p.x, p.y, p.steps, p.face].every(Number.isFinite) &&
        p.x >= 0 &&
        p.y >= 0 &&
        p.x <= (s.playing ? maps[s.mapId].w : 1800) &&
        p.y <= (s.playing ? maps[s.mapId].h : 1200),
    )
  );
}
export class Room {
  constructor(limit, name) {
    this.options = defaultOptions();
    this.mapId = 0;
    this.rules = defaults();
    this.limit = limit;
    this.speed = 1;
    this.playing = false;
    this.members = new Map();
    this.add(0, { v: version, name });
  }
  place(p) {
    if (this.playing) {
      const [x, y] = maps[this.mapId].spots[p.slot];
      Object.assign(p, { x, y, dir: [0, 0], steps: 0 });
      return;
    }
    const [x, y] = world(false).spawn;
    Object.assign(p, {
      x: x + (((p.slot + 7) % 5) - 2) * 88,
      y: y + (Math.floor(((p.slot + 7) % 15) / 5) - 1) * 88,
      dir: [0, 0],
      steps: 0,
    });
  }
  add(id, m) {
    if (m?.v !== version)
      return "バージョンが異なります。再読み込みしてください";
    if (this.playing) return "ゲーム開始後は参加できません";
    if (this.members.size >= this.limit) return "ルームは満員です";
    if (!validName(m.name) || this.members.has(id)) return "参加情報が不正です";
    const free = (k) =>
      colors.findIndex(
        (_, i) => ![...this.members.values()].some((p) => p[k] === i),
      );
    const p = {
      ...spawn(world(false), m.name.trim()),
      id,
      color: free("color"),
      slot: free("slot"),
      seq: -1,
    };
    this.place(p);
    this.members.set(id, p);
  }
  command(id, m, now = performance.now()) {
    const p = this.members.get(id);
    if (!p || p.offline || !m || this.match?.stage(now)) return;
    if (
      m.t === "move" &&
      Number.isSafeInteger(m.seq) &&
      m.seq > p.seq &&
      [m.x, m.y].every((n) => Number.isFinite(n) && Math.abs(n) <= 1)
    ) {
      p.seq = m.seq;
      p.dir = [m.x, m.y];
      p.at = now;
    }
    if (this.playing) {
      if (this.match && m.t !== "move") {
        if (
          this.match.phase !== "field" ||
          p.vent >= 0 ||
          m.t !== "use" ||
          !nearby(maps[this.mapId], p).dest
        ) {
          this.match.action(p, m, now);
          return;
        }
      }
      if (m.t === "use" && !p.ride) {
        const a = nearby(maps[this.mapId], p);
        if (
          a.dest &&
          !(
            a.label === "移動床" &&
            [...this.members.values()].some((q) => q.ride?.label === "移動床")
          )
        )
          p.ride = { ...a, x: p.x, y: p.y, at: now };
      }
      return;
    }
    if (
      m.t === "color" &&
      colorOK(m.color) &&
      ![...this.members.values()].some((q) => q.color === m.color)
    )
      p.color = m.color;
    if (id !== 0) return;
    if (m.t === "options" && validOptions(m.options))
      this.options = { ...m.options };
    if (m.t === "plan" && [0, 1, 2].includes(m.mapId)) this.mapId = m.mapId;
    if (m.t === "rules" && validRules(m.rules)) this.rules = m.rules;
    if (m.t === "speed" && [0.75, 1, 1.25, 1.5].includes(m.speed))
      this.speed = m.speed;
    if (
      m.t === "start" &&
      (this.solo ||
        (this.members.size >= 4 &&
          ![...this.members.values()].some((p) => p.offline)))
    ) {
      this.playing = true;
      deal(this.members.values(), this.rules, this.options);
      this.members.forEach((q) => this.place(q));
      if (!this.solo) this.match = new Match(this, now);
    }
  }
  remove(id) {
    if (!this.members.delete(id)) return false;
    this.match?.leave(id);
    return true;
  }
  view(id) {
    const s = this.snapshot();
    return this.match
      ? this.match.view(id, s)
      : { ...s, job: this.solo ? "echo" : "crew" };
  }
  tick(now, dt) {
    this.match?.tick(now);
    if (this.match && (this.match.phase !== "field" || this.match.stage(now)))
      return;
    this.members.forEach((p) => {
      if (this.match && p.vent >= 0) return;
      if (p.ride) {
        let a = p.ride,
          t = Math.min(1, (now - a.at) / a.duration);
        p.x = a.x + (a.dest[0] - a.x) * t;
        p.y = a.y + (a.dest[1] - a.y) * t;
        if (t >= 1) p.ride = null;
        return;
      }
      const { x, y } = p;
      if (now - p.at < 400)
        move(
          p,
          this.playing ? maps[this.mapId] : world(false),
          p.dir,
          dt,
          this.speed,
        );
      if (this.match?.fault?.id === 4 && !p.out) {
        if (crosses(doors[this.mapId][this.match.fault.door], { x, y }, p))
          Object.assign(p, { x, y });
      }
    });
  }
  snapshot() {
    return {
      v: version,
      mapId: this.mapId,
      options: this.options,
      rules: this.rules,
      playing: this.playing,
      limit: this.limit,
      speed: this.speed,
      list: [...this.members.values()].map(
        ({ id, name, color, x, y, face, steps, ride, offline }) => ({
          offline: !!offline,
          lift: ride?.label === "移動床",
          id,
          name,
          color,
          x,
          y,
          face,
          steps,
        }),
      ),
    };
  }
}
