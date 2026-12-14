import { spawn, move } from "../player/move.js";
import { world } from "../maps/ship.js";
export const version = "orbit-2.0";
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
  return (
    s?.v === version &&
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
        p.x <= 1800 &&
        p.y <= 1200,
    )
  );
}
export class Room {
  constructor(limit, name) {
    this.limit = limit;
    this.speed = 1;
    this.playing = false;
    this.members = new Map();
    this.add(0, { v: version, name });
  }
  place(p) {
    const [x, y] = world(this.playing).spawn;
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
  command(id, m, now) {
    const p = this.members.get(id);
    if (!p || !m) return;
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
    if (this.playing) return;
    if (
      m.t === "color" &&
      colorOK(m.color) &&
      ![...this.members.values()].some((q) => q.color === m.color)
    )
      p.color = m.color;
    if (id !== 0) return;
    if (m.t === "speed" && [0.75, 1, 1.25, 1.5].includes(m.speed))
      this.speed = m.speed;
    if (m.t === "start" && this.members.size >= 4) {
      this.playing = true;
      this.members.forEach((q) => this.place(q));
    }
  }
  tick(now, dt) {
    this.members.forEach((p) => {
      if (now - p.at < 400) move(p, world(this.playing), p.dir, dt, this.speed);
    });
  }
  snapshot() {
    return {
      v: version,
      playing: this.playing,
      limit: this.limit,
      speed: this.speed,
      list: [...this.members.values()].map(
        ({ id, name, color, x, y, face, steps }) => ({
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
