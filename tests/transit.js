import { maps } from "../src/maps/approved.js";
import { routes } from "../src/maps/routes.js";
import { devices, doors, inReach } from "../src/maps/equipment.js";
import { Room } from "../src/core/room.js";
import { move } from "../src/player/move.js";
import assert from "node:assert/strict";
import fs from "node:fs";
const root = "../review15/tests/";
fs.mkdirSync(root, { recursive: true });
const previous = process.env.OLD ? (await import(process.env.OLD)).maps : null;
const results = [];
for (const m of maps) {
  const r = new Room(4, "測定");
  r.mapId = m.id;
  r.solo = true;
  r.command(0, { t: "start" }, 0);
  const p = r.members.get(0),
    clips = [];
  let time = 500,
    seq = 0,
    checks = 0;
  const put = ([x, y]) =>
    Object.assign(p, { x, y, steps: 0, face: 1, dir: [0, 0], ride: null });
  const frame = () => [p.x, p.y, p.steps, p.face];
  function walk(path, record = true) {
    put(path[0]);
    const frames = [frame()];
    if (!m.free(p.x, p.y)) return null;
    for (const [x, y] of path.slice(1)) {
      for (let j = 0; j < 500; j++) {
        let a = x - p.x,
          b = y - p.y,
          d = Math.hypot(a, b);
        if (d < 0.02) break;
        let scale = Math.max(11.5, d);
        r.command(
          0,
          { t: "move", x: a / scale, y: b / scale, seq: ++seq },
          time,
        );
        const old = [p.x, p.y];
        r.tick((time += 50), 0.05);
        if (!m.free(p.x, p.y) || Math.hypot(p.x - old[0], p.y - old[1]) < 0.01)
          return null;
        frames.push(frame());
      }
      if (Math.hypot(p.x - x, p.y - y) > 0.03) return null;
    }
    return frames;
  }
  for (const [i, line] of m.paths.entries()) {
    const path = [];
    for (let j = 0; j < line.length; j += 2)
      path.push(m.point(...line.slice(j, j + 2)));
    let old = "";
    if (previous)
      for (let j = 1; j < path.length; j++) {
        const [x, y] = path[j - 1],
          [a, b] = path[j],
          n = Math.ceil(Math.hypot(x - a, y - b) / 4);
        for (let t = 0; t <= n && !old; t++) {
          const u = x + ((a - x) * t) / n,
            v = y + ((b - y) * t) / n;
          if (!previous[m.id].free(u, v))
            old = Math.round(u) + " / " + Math.round(v);
        }
      }
    const f = walk(path),
      rev = walk(path.slice().reverse());
    assert(f && rev, "map " + m.id + " route " + (i + 1));
    const label =
      "P" + String(i + 1).padStart(2, "0") + " " + routes[m.id][i][0];
    clips.push({ label, f, rev });
    results.push([
      m.id + 1,
      label,
      "PASS",
      "PASS",
      f.length - 1,
      rev.length - 1,
      old,
    ]);
  }
  for (const [i, pair] of m.links.entries()) {
    const clip = { label: i === 3 ? "移動床" : "はしご " + (i + 1) };
    for (let j = 0; j <= 1; j++) {
      put(pair[j]);
      const frames = [frame()];
      r.command(0, { t: "use" }, time);
      assert(p.ride);
      while (p.ride) {
        r.tick((time += 50), 0.05);
        frames.push(frame());
      }
      assert.deepEqual([p.x, p.y], pair[1 - j]);
      assert(m.free(p.x, p.y));
      clip[j ? "rev" : "f"] = frames;
    }
    clips.push(clip);
    results.push([
      3,
      clip.label,
      "PASS",
      "PASS",
      clip.f.length - 1,
      clip.rev.length - 1,
      "",
    ]);
  }
  for (const [i, [x, y, v]] of doors[m.id].entries()) {
    const a = [x - 45 * v, y - 45 * (1 - v)],
      b = [x + 45 * v, y + 45 * (1 - v)];
    assert(walk([a, b]) && walk([b, a]));
    r.match = {
      stage() {
        return null;
      },
      tick() {},
      phase: "field",
      fault: { id: 4, door: i },
    };
    assert(!walk([a, b]) && !walk([b, a]));
    r.match = null;
    assert(walk([a, b]) && walk([b, a]));
  }
  for (const [i, [x, y]] of devices[m.id].entries())
    assert(m.free(x, y) && inReach(m, { x, y }, i));
  // Sweep both sides of obstacles and diagonals using real movement at maximum speed.
  for (let x = 10; x < m.w; x += 12)
    for (let y = 10; y < m.h; y += 12)
      if (m.free(x, y)) {
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            if ((!dx && !dy) || m.free(x + dx * 18, y + dy * 18)) continue;
            const q = { x, y, steps: 0 };
            for (let j = 0; j < 3; j++) {
              move(q, m, [dx, dy], 0.05, 1.5);
              assert(m.free(q.x, q.y));
              checks++;
            }
          }
      }
  fs.writeFileSync(root + "track" + m.id + ".json", JSON.stringify(clips));
  console.log(
    "Map",
    m.id + 1,
    "bidirectional",
    clips.length,
    "boundary moves",
    checks,
    "gates 4/4",
  );
}
fs.writeFileSync(
  root + "routes.csv",
  "\ufeffマップ,区間,往路,復路,往路ステップ,復路ステップ,旧版で最初に阻まれた座標（ワールド単位）\n" +
    results.map((a) => a.join(",")).join("\n"),
);
// Independent negative probes on walls between adjacent decks.
for (const [id, x, y] of [
  [1, 389, 273],
  [2, 165, 141],
  [2, 485, 220],
  [2, 291, 132],
  [2, 337, 354],
  [2, 641, 355],
  [0, 145, 194],
]) {
  const m = maps[id];
  assert(!m.free(...m.point(x, y)), [id, x, y].join());
}
