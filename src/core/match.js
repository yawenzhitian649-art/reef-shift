import { doors, crosses } from "../maps/equipment.js";
import {
  assign,
  pause,
  operate,
  expire,
  clearFault,
} from "../tasks/catalog.js";
import { destination } from "../maps/vents.js";
import { maps, nearby } from "../maps/approved.js";
import { lookup, listRoles } from "../roles/registry.js";
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const team = (p) => lookup(p.job).team;
export class Match {
  constructor(room, now) {
    this.room = room;
    this.opt = room.options;
    this.nextMeeting = now + 1000 * this.opt.delay;
    this.map = maps[room.mapId];
    this.phase = "field";
    this.bodies = [];
    this.now = now;
    this.turn = 0;
    assign(this);
    for (const p of this.all()) {
      Object.assign(p, {
        out: false,
        vent: -1,
        tasks: new Set(),
        calls: this.opt.calls,
        uses: 0,
        effectUntil: 0,
        ride: null,
        next: now + 5000,
      });
    }
  }
  all() {
    return [...this.room.members.values()];
  }
  alive() {
    return this.all().filter((p) => !p.out);
  }
  progress() {
    let crew = this.all().filter((p) => team(p) === "crew");
    return [
      crew.reduce((sum, p) => sum + p.tasks.size, 0),
      crew.reduce((n, p) => n + p.order.length, 0),
    ];
  }
  needed() {
    return Math.min(
      this.opt.helpers,
      this.alive().filter((p) => team(p) === "crew").length,
    );
  }
  resolveRepair() {
    if (!this.fault) return;
    for (const i of this.helpers)
      if (!this.room.members.has(i) || this.room.members.get(i).out)
        this.helpers.delete(i);
    if (this.helpers.size >= this.needed()) clearFault(this);
  }
  check() {
    this.resolveRepair();
    if (this.phase === "end") return;
    const live = this.alive(),
      bad = live.filter((p) => team(p) === "impostor").length,
      [n, total] = this.progress();
    const winner = this.failure
      ? "impostor"
      : !bad || (total && n >= total)
        ? "crew"
        : bad * 2 >= live.length
          ? "impostor"
          : null;
    const context = {
      winner,
      live,
      progress: [n, total],
      turn: this.turn,
      players: this.all(),
    };
    const winners = this.all()
      .filter((p) => lookup(p.job).wins(context, p))
      .map((p) => p.id);
    if (winner || winners.length) {
      this.phase = "end";
      this.result = {
        winner,
        winners,
        reason:
          this.failure ||
          (!bad
            ? "インポスター不在"
            : total && n >= total
              ? "全タスク完了"
              : winner
                ? "生存人数の条件達成"
                : "固有条件達成"),
        cast: this.all().map((p) => [p.id, p.job]),
      };
    }
  }
  sight(p) {
    return (
      810 *
      (team(p) === "impostor"
        ? this.opt.badSight
        : this.opt.crewSight * (this.fault?.id === 0 ? 0.32 : 1))
    );
  }
  see(p, q, max = this.sight(p)) {
    if (
      this.fault?.id === 4 &&
      crosses(doors[this.map.id][this.fault.door], p, q)
    )
      return false;
    return (
      distance(p, q) <= Math.min(max, this.sight(p)) &&
      this.map.visible(p.x, p.y, q.x, q.y)
    );
  }
  rule(p) {
    return this.room.rules[listRoles().findIndex((r) => r.id === p.job)];
  }
  target(p) {
    return this.alive()
      .filter(
        (q) =>
          team(q) !== "impostor" &&
          !q.ride &&
          q.vent < 0 &&
          this.see(p, q, this.rule(p)[3]),
      )
      .sort((a, b) => distance(p, a) - distance(p, b))[0];
  }
  enter(p, reason) {
    clearFault(this);
    this.phase = "meeting";
    this.turn++;
    this.voteAt = this.now + this.opt.discuss * 1000;
    this.until = this.voteAt + this.opt.vote * 1000;
    this.reason = p.name + "　" + reason;
    this.votes = new Map();
    this.chat = [];
    for (const q of this.all()) {
      pause(q, this.now);
      q.dir = [0, 0];
      q.ride = null;
      q.vent = -1;
    }
  }
  tally() {
    if (this.phase !== "meeting") return;
    const ids = this.alive().map((p) => p.id);
    for (const [id, v] of this.votes)
      if (!ids.includes(id) || (v !== -1 && !ids.includes(v)))
        this.votes.delete(id);
    if (this.now < this.until && this.votes.size < ids.length) return;
    const scores = [-1, ...ids]
      .map((id) => [
        id,
        [...this.votes.values()].filter((v) => v === id).length,
      ])
      .sort((a, b) => b[1] - a[1]);
    const [id, n] = scores[0],
      tie = n === scores[1]?.[1];
    let msg = tie ? "同数のため追放なし" : "スキップ";
    if (!tie && id !== -1) {
      let q = this.room.members.get(id);
      q.out = true;
      msg =
        q.name +
        " を追放" +
        (this.opt.reveal ? "（" + lookup(q.job).name + "）" : "");
    }
    this.summary = {
      msg,
      scores,
      ...(this.opt.anonymous ? {} : { ballots: [...this.votes] }),
    };
    this.nextMeeting = this.now + this.opt.delay * 1000;
    this.phase = "field";
    this.bodies = [];
    for (let p of this.all()) {
      this.room.place(p);
      p.next = this.now + 5000;
      p.effectUntil = 0;
    }
    this.check();
  }
  leave(id) {
    this.bodies = this.bodies.filter((b) => b.id !== id);
    this.check();
    this.tally();
  }
  tick(now) {
    this.now = now;
    expire(this);
    if (this.phase === "meeting") this.tally();
  }
  action(p, m, now) {
    this.now = now;
    expire(this);
    if (this.phase === "end") {
      if (p.id === 0 && m.t === "return") {
        this.room.playing = false;
        this.room.match = null;
        for (const q of this.all()) {
          q.job = "crew";
          q.ride = null;
          q.vent = -1;
          q.out = false;
          this.room.place(q);
        }
      }
      return;
    }
    if (this.phase === "meeting") {
      if (p.out || m.turn !== this.turn || now >= this.until) return;
      if (
        m.t === "chat" &&
        typeof m.text === "string" &&
        m.text.trim() &&
        m.text.length <= 80 &&
        now >= (p.chatAt || 0)
      ) {
        this.chat.push([
          p.name,
          p.id,
          m.text.trim().replace(/[\u0000-\u001f\u202a-\u202e]/g, " "),
        ]);
        this.chat = this.chat.slice(-18);
        p.chatAt = now + 500;
      }
      if (
        m.t === "vote" &&
        now >= this.voteAt &&
        !this.votes.has(p.id) &&
        (m.id === -1 || this.alive().some((q) => q.id === m.id))
      ) {
        this.votes.set(p.id, m.id);
        this.tally();
      }
      return;
    }
    if (p.ride) return;
    const bad = team(p) === "impostor",
      a = nearby(this.map, p);
    if (p.vent >= 0) {
      if (m.t === "vent" && [1, -1].includes(m.dir)) {
        const v = this.map.vents;
        p.vent = destination(this.map.id, p.vent, m.dir);
        [p.x, p.y] = v[p.vent];
      } else if (m.t === "use") p.vent = -1;
      return;
    }
    if (["begin", "finish", "fault", "pause"].includes(m.t))
      return operate(this, p, m, bad);
    if (
      !p.out &&
      m.t === "report" &&
      this.bodies.some((b) => this.see(p, b, 205))
    )
      this.enter(p, "通報");
    else if (
      !p.out &&
      m.t === "ability" &&
      now >= p.next &&
      (!this.rule(p)[4] || p.uses < this.rule(p)[4])
    ) {
      if (!bad) {
        const role = lookup(p.job);
        if (!role.ability || !role.canUse(p)) return;
        role.use(p, now / 1000);
        p.effectUntil = now + this.rule(p)[5] * 1000;
      } else {
        let q = this.target(p);
        if (!q) return;
        q.out = true;
        pause(q, now);
        this.bodies.push({ x: q.x, y: q.y, id: q.id, color: q.color });
      }
      p.uses++;
      p.next = now + this.rule(p)[2] * 1000;
      this.check();
    } else if (m.t === "use" && !a.dest) {
      if (a.label === "緊急会議" && !p.out && p.calls) {
        if (this.fault || now < this.nextMeeting) return;
        p.calls--;
        this.enter(p, "緊急会議");
      } else if (a.label === "ベント" && bad && !p.out) {
        p.vent = this.map.vents.findIndex(([x, y]) =>
          this.see(p, { x, y }, 115),
        );
        if (p.vent >= 0) [p.x, p.y] = this.map.vents[p.vent];
      }
    }
  }
  view(id, state) {
    let p = this.room.members.get(id),
      field = this.phase === "field";
    const bodies = field ? this.bodies.filter((b) => this.see(p, b)) : [];
    for (let q of state.list) {
      let u = this.room.members.get(q.id);
      if (!field) q.out = u.out;
      if (q.id !== id && (!field || u.vent >= 0 || u.out || !this.see(p, u))) {
        Object.assign(q, {
          hidden: true,
          x: 0,
          y: 0,
          steps: 0,
          face: 1,
          lift: false,
        });
      }
    }
    return {
      ...state,
      job: p.job,
      phase: this.phase,
      turn: this.turn,
      out: p.out,
      vent: p.vent,
      progress: this.progress(),
      tasks: [...p.tasks],
      grace: this.alive().length <= 6 ? this.opt.grace : 0,
      order: team(p) === "crew" && this.fault?.id !== 1 ? p.order : [],
      fault: this.fault
        ? {
            ...this.fault,
            helped: this.helpers.has(id),
            count: this.helpers.size,
            needed: this.needed(),
            left: Math.ceil((this.fault.end - this.now) / 1000),
          }
        : null,
      cd: Math.max(0, Math.ceil((this.readyAt - this.now) / 1000)),
      calls: p.calls,
      vision: this.sight(p),
      uses: p.uses,
      effect: Math.max(0, p.effectUntil - this.now),
      origin: p.wave ? [p.wave.x, p.wave.y] : null,
      meetingWait: Math.max(0, Math.ceil((this.nextMeeting - this.now) / 1000)),
      inRange: p.job !== "impostor" || !!this.target(p),
      wait: Math.max(0, Math.ceil((p.next - this.now) / 1000)),
      bodies,
      report: bodies.some((b) => distance(p, b) <= 205),
      summary: this.summary,
      meeting:
        this.phase === "meeting"
          ? {
              reason: this.reason,
              chat: this.chat,
              voted: [...this.votes.keys()],
              discuss: this.now < this.voteAt,
              seconds: Math.ceil(
                ((this.now < this.voteAt ? this.voteAt : this.until) -
                  this.now) /
                  1000,
              ),
            }
          : null,
      result: this.result,
    };
  }
}
