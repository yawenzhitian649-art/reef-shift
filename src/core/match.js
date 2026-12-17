import {
  initPowers,
  perform,
  award,
  eliminate,
  replace,
  updatePowers,
  disguise,
  info,
  enterMeeting,
  allowed,
  canVent,
  engineer,
  jammed,
} from "../roles/powers.js";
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
const roleOf = (p) => lookup(p.job);
export class Match {
  constructor(room, now) {
    this.room = room;
    this.opt = room.options;
    this.nextMeeting = now + 1000 * this.opt.delay;
    this.map = maps[room.mapId];
    this.phase = "field";
    this.bodies = [];
    this.now = now;
    this.earned = new Set();
    this.recruited = 0;
    this.turn = 0;
    this.roster = this.all().map(({ id, name, color }) => ({
      id,
      name,
      color,
    }));
    this.timeline = [];
    this.play(["launch", 1450], ["role", 2650]);
    this.nextMeeting += this.holdUntil - now;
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
        next: this.holdUntil + 5000,
      });
    }
    initPowers(this);
  }
  play(...stages) {
    this.holdUntil = this.now;
    this.timeline = this.room.presentations
      ? stages.map(([kind, ms]) => ({ kind, end: (this.holdUntil += ms) }))
      : [];
  }
  stage(now = this.now) {
    return this.timeline.find((s) => s.end > now)?.kind || null;
  }
  all() {
    return [...this.room.members.values()];
  }
  alive() {
    return this.all().filter((p) => !p.out);
  }
  progress() {
    let crew = this.all().filter((p) => roleOf(p).tasks);
    return [
      crew.reduce((sum, p) => sum + p.tasks.size, 0),
      crew.reduce((n, p) => n + p.order.length, 0),
    ];
  }
  needed() {
    return Math.min(
      this.opt.helpers,
      this.alive().filter((p) => roleOf(p).tasks).length,
    );
  }
  resolveRepair() {
    if (!this.fault) return;
    for (const i of this.helpers)
      if (!this.room.members.has(i) || this.room.members.get(i).out)
        this.helpers.delete(i);
    if (this.helpers.size >= this.needed()) clearFault(this);
  }
  check(expelled = null) {
    this.resolveRepair();
    if (this.phase === "end") return;
    const third = !this.failure && award(this, expelled);
    const live = this.alive();
    const bad = live.filter((p) => roleOf(p).countAs === "impostor").length;
    const hostile = live.some((p) => p.job === "jackal");
    const [n, total] = this.progress();
    const winner = this.failure
      ? "impostor"
      : third
        ? "third"
        : (total && n >= total) || (!bad && !hostile)
          ? "crew"
          : !hostile && bad && bad * 2 >= live.length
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
      for (const id of this.earned)
        if (this.room.members.has(id) && !winners.includes(id))
          winners.push(id);
      if (this.stage() !== "tally" && this.stage() !== "eject") this.play();
      this.phase = "end";
      this.result = {
        winner,
        winners,
        reason:
          this.failure ||
          (winner === "third"
            ? "独自勝利条件を達成"
            : !bad && !hostile
              ? "敵対勢力不在"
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
      (roleOf(p).sabotage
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
  attackRule(p) {
    return roleOf(p).sabotage
      ? this.room.rules[listRoles().findIndex((r) => r.id === "impostor")]
      : this.rule(p);
  }
  target(p, recruit = false) {
    return this.alive()
      .filter(
        (q) =>
          q !== p &&
          allowed(this, p, q) &&
          !q.offline &&
          roleOf(q).countAs !== roleOf(p).countAs &&
          (!recruit || roleOf(q).tasks) &&
          !q.ride &&
          q.vent < 0 &&
          this.see(p, q, this.attackRule(p)[3]),
      )
      .sort((a, b) => distance(p, a) - distance(p, b))[0];
  }
  enter(p, reason) {
    enterMeeting(this);
    clearFault(this);
    this.phase = "meeting";
    this.turn++;
    this.caller = p.id;
    this.play([reason === "通報" ? "report" : "emergency", 1700]);
    this.voteAt = this.holdUntil + this.opt.discuss * 1000;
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
    const weighted = [];
    for (const [voter, choice] of this.votes) {
      const a = this.room.members.get(voter),
        weight = a.job === "mayor" ? this.rule(a)[7] || 2 : 1;
      for (let t = 0; t < weight; t++) weighted.push([voter, choice]);
    }
    for (const [a, b] of this.swaps)
      if (ids.includes(a) && ids.includes(b))
        for (const row of weighted)
          row[1] = row[1] === a ? b : row[1] === b ? a : row[1];
    const scores = [-1, ...ids]
      .map((id) => [id, weighted.filter(([, v]) => v === id).length])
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
    const expelled = tie || id === -1 ? null : id;
    this.play(["tally", 3150], ...(expelled === null ? [] : [["eject", 2500]]));
    this.summary = {
      expelled,
      turn: this.turn,
      msg,
      scores,
      ...(this.opt.anonymous ? {} : { ballots: weighted }),
    };
    this.nextMeeting = this.holdUntil + this.opt.delay * 1000;
    this.phase = "field";
    this.bodies = [];
    for (let p of this.all()) {
      this.room.place(p);
      p.next = Math.max(p.power.promotionReady || 0, this.holdUntil + 5000);
      p.effectUntil = 0;
    }
    this.check(expelled);
  }
  leave(id) {
    this.bodies = this.bodies.filter((b) => b.id !== id);
    this.check();
    this.tally();
  }
  tick(now) {
    this.now = now;
    expire(this);
    updatePowers(this);
    if (this.phase === "meeting") this.tally();
  }
  action(p, m, now) {
    this.now = now;
    expire(this);
    updatePowers(this);
    if (p.offline || this.stage()) return;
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
    if (m.t === "power") {
      const before = p.power,
        uses = before.uses,
        sample = before.sample,
        anchor = before.anchor,
        copy = before.copy,
        message = before.message;
      perform(this, p, m);
      if (
        before === p.power &&
        uses === before.uses &&
        sample === before.sample &&
        anchor === before.anchor &&
        copy === before.copy &&
        message === before.message &&
        !(before.display > now)
      ) {
        before.message = "対象・距離・発動条件を確認してください";
        before.display = now + 2500;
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
    const bad = roleOf(p).sabotage,
      a = nearby(this.map, p);
    if (p.vent >= 0) {
      if (m.t === "vent" && [1, -1].includes(m.dir)) {
        const v = this.map.vents;
        p.vent = destination(this.map.id, p.vent, m.dir);
        [p.x, p.y] = v[p.vent];
      } else if (m.t === "use") p.vent = -1;
      return;
    }
    if (["begin", "finish", "fault", "pause"].includes(m.t)) {
      if (
        !bad &&
        !roleOf(p).tasks &&
        !(
          p.job === "madmate" &&
          (m.t === "pause" ||
            (m.repair === true ? this.opt.madRepair : this.opt.madTasks))
        )
      )
        return;
      return operate(this, p, m, bad);
    }
    if (
      !p.out &&
      m.t === "report" &&
      this.bodies.some((b) => this.see(p, b, 205))
    )
      this.enter(p, "通報");
    else if (
      !p.out &&
      (m.t === "ability" || m.t === "recruit") &&
      now >= p.next &&
      !jammed(this, p) &&
      (!(roleOf(p).sabotage && p.job !== "impostor" ? 0 : this.rule(p)[4]) ||
        p.uses < this.rule(p)[4])
    ) {
      if (m.t === "recruit") {
        if (
          p.job !== "jackal" ||
          !this.opt.recruit ||
          this.recruited >= this.opt.recruitLimit
        )
          return;
        const q = this.target(p, true);
        if (!q) return;
        replace(this, q, "sidekick");
        this.recruited++;
      } else if (!roleOf(p).attack) {
        const role = lookup(p.job);
        if (!role.ability || !role.canUse(p)) return;
        role.use(p, now / 1000);
        p.effectUntil = now + this.rule(p)[5] * 1000;
      } else {
        let q = this.target(p);
        if (!q) return;
        eliminate(this, q);
      }
      p.uses++;
      p.next = now + this.attackRule(p)[2] * 1000;
      this.check();
    } else if (m.t === "use" && !a.dest) {
      if (a.label === "緊急会議" && !p.out && p.calls) {
        if (this.fault || now < this.nextMeeting) return;
        p.calls--;
        this.enter(p, "緊急会議");
      } else if (
        a.label === "ベント" &&
        canVent(this, p) &&
        !p.out &&
        (p.job !== "engineer" || engineer(this, p))
      ) {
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
      if (field) Object.assign(q, disguise(this, u) || {});

      if (
        q.id !== id &&
        (!field ||
          (u.power.active === "phantom" && u.power.until > this.now) ||
          u.vent >= 0 ||
          u.out ||
          !this.see(p, u))
      ) {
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
      stage: this.stage(),
      roster:
        !field || this.stage()
          ? this.roster.map((q) => ({
              ...q,
              disconnected:
                !this.room.members.has(q.id) ||
                !!this.room.members.get(q.id)?.offline,
            }))
          : undefined,
      job: p.job,
      power: info(this, p),
      phase: this.phase,
      turn: this.turn,
      out: p.out,
      vent: p.vent,
      progress: this.fault?.id===1 ? [0,0] : this.progress(),
      tasks: this.fault?.id===1?[]:[...p.tasks],
      grace: this.alive().length <= 6 ? this.opt.grace : 0,
      order:
        (roleOf(p).tasks || (p.job === "madmate" && this.opt.madTasks)) &&
        this.fault?.id !== 1
          ? p.order
          : [],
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
      origin: p.wave && p.effectUntil > this.now ? [p.wave.x, p.wave.y] : null,
      meetingWait: Math.max(0, Math.ceil((this.nextMeeting - this.now) / 1000)),
      inRange: !roleOf(p).attack || !!this.target(p),
      earned: this.earned.has(id),
      ...(p.job === "jackal" && this.opt.recruit
        ? { recruitLeft: this.opt.recruitLimit - this.recruited }
        : {}),
      wait: Math.max(0, Math.ceil((p.next - this.now) / 1000)),
      bodies,
      report: bodies.some((b) => distance(p, b) <= 205),
      summary: this.summary,
      meeting:
        this.phase === "meeting"
          ? {
              reason: this.reason,
              caller: this.caller,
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
