import { lane, trim, mounting, cargoSeal } from "./finish17.js";
import { tiles } from "./tiles15.js";
import { rooms, cabins, decks } from "../maps/rooms14.js";
const largeKeys =
  "bunk locker council helm vista oxygen fruit sprouts hoist jet shuttle ladder cctv drones coils capsule crew".split(
    " ",
  );
const floors =
  "power freight turbine lounge hall lounge freight radio radio power clinic power freight clinic radio".split(
    " ",
  );
const lamps =
  "ffcf42 f79236 ff6436 ffd76b 9c97ff db626d ffaa31 60ecbe 5baaff 9576fc 5edbd8 61ed8f 97ff54 c082ff ff8094"
    .split(" ")
    .map((x) => "#" + x);
const fresh =
  "call work arm lab dna watch chart scanner jack blue drums gauges rotor chill loom sill info".split(
    " ",
  );
const surfaces = [
  "lounge",
  "freight",
  "clinic",
  "clinic",
  "radio",
  "power",
  "freight",
  "turbine",
  "radio",
  "hall",
];
const hues = [
  "#ffce7c",
  "#ec8936",
  "#ac76fe",
  "#61e2cd",
  "#cf5878",
  "#e8bb37",
  "#96bc63",
  "#f35c3e",
  "#499cff",
  "#48e7fb",
];
const finishes = [
  "lounge",
  "clinic",
  "radio",
  "power",
  "freight",
  "turbine",
  "hall",
];
const sprites = {
  L1: "meeting",
  L2: "dining",
  L3: "dining",
  L4: "bench",
  L5: "plants",
  L6: "plants",
  F1: "bed",
  F2: "bed",
  F4: "panel",
  T1: "wiring",
  T2: "reader",
  T4: "filter",
  T8: "samples",
};
const extra = [
  "console",
  "engine",
  "antenna",
  "cases",
  "shelf",
  "pipe",
  "radio",
  "freight",
  "turbine",
  "door",
];
export const art = {};
export const assetsReady = Promise.all(
  [
    ...new Set([
      ...Object.values(sprites),
      ...largeKeys,
      ...extra,
      ...fresh,
      "vent",
      ...finishes,
      ...finishes.map((f) => f + "-wall"),
    ]),
  ].map((name) => {
    const path =
        (largeKeys.includes(name)
          ? "assets/deck16/"
          : fresh.includes(name)
            ? "assets/deck15/"
            : extra.includes(name.replace("-wall", ""))
              ? "assets/deck14/"
              : "assets/pilot13/") +
        name +
        ".webp",
      i = (art[name] = new Image());
    i.src = window.art?.[path] || path;
    return i.decode();
  }),
);
export const upgraded = (m) => m.id <= 2 && !m.fullArt;
export function grate(c, x, y) {
  c.save();
  c.fillStyle = "#06182c99";
  c.fillRect(x - 52, y - 26, 104, 58);
  c.fillStyle = "#66ebd5";
  c.fillRect(x - 32, y + 28, 64, 3);
  c.restore();
  c.drawImage(art.vent, x - 50, y - 28, 100, 56);
}
function tile(c, k) {
  let pattern = c.createPattern(art[k], "repeat");
  pattern.setTransform(new DOMMatrix().scale(0.72));
  return pattern;
}
const masks = new WeakMap();
function edge(c, m, f, [x, y], [a, b], height) {
  const l = Math.hypot(a - x, b - y),
    u = (a - x) / l,
    v = (b - y) / l;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(v, u));
  if (!masks.has(m)) masks.set(m, new Map());
  const dict = masks.get(m),
    key = [x, y, a, b, height].join();
  let mask = dict.get(key);
  if (!mask) {
    mask = new Path2D();
    let start = -1;
    for (let i = 0; i <= l + 2; i += 2) {
      const wall = i < l && !m.floor(x + u * i + v * 3, y + v * i - u * 3);
      if (wall && start < 0) start = i;
      if (!wall && start >= 0) {
        mask.rect(start, 0, i - start + 0.2, height);
        start = -1;
      }
    }
    dict.set(key, mask);
  }
  c.clip(mask);
  const count = Math.max(1, Math.round(l / 260));
  for (let i = 0; i < count; i++)
    c.drawImage(art[f + "-wall"], (l * i) / count, 0, l / count + 1, height);
  c.restore();
}
function corridor(c, m, hit) {
  c.save();
  const sides = [];
  for (const [i, line] of m.paths.entries()) {
    const radius = m.widths[i] * m.k;
    for (let n = 2; n < line.length; n += 2) {
      const [x, y] = m.point(...line.slice(n - 2, n)),
        [a, b] = m.point(...line.slice(n, n + 2)),
        l = Math.hypot(a - x, b - y),
        dx = ((b - y) * radius) / l,
        dy = ((x - a) * radius) / l;
      if (
        !hit(
          Math.min(x, a) - radius,
          Math.min(y, b) - radius,
          Math.max(x, a) + radius,
          Math.max(y, b) + radius,
        )
      )
        continue;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(a, b);
      c.lineWidth = 2 * radius;
      c.lineCap = "round";
      c.strokeStyle = tile(c, "hall");
      c.stroke();
      if (l > 202) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(b - y, a - x));
        lane(c, m, l, radius);
        for (let u = 105; u < l - 55; u += 202)
          for (const sign of [-1, 1]) {
            c.fillStyle = "#6ae6ff";
            c.shadowColor = "#49e5fc";
            c.shadowBlur = 9;
            c.fillRect(u - 22, sign * (radius - 36) - 2, 44, 4);
          }
        c.restore();
      }
      sides.push(
        [
          [x + dx, y + dy],
          [a + dx, b + dy],
        ],
        [
          [a - dx, b - dy],
          [x - dx, y - dy],
        ],
      );
    }
  }
  for (const [a, b] of sides) edge(c, m, "hall", a, b, 29);
  c.restore();
}
export function interior(c, m, ...args) {
  tiles(c, m, ...args, paint);
}
function paint(g, m, hit) {
  g.fillStyle = "#090f1d";
  g.fillRect(-512, -512, m.w + 1024, m.h + 1024);
  corridor(g, m, hit);
  [rooms, cabins, decks][m.id].forEach((r, i) => {
    if (!hit(r.x, r.y, r.x + r.w, r.y + r.h)) return;
    const f = [finishes, surfaces, floors][m.id][i],
      path = new Path2D("M" + r.poly.map((t) => t.join(",")).join("L") + "Z");
    g.save();
    g.clip(path);
    g.fillStyle = tile(g, f);
    g.fill(path);
    if (m.id !== 2 && (i === 0 || i === 4)) {
      g.fillStyle = i === 0 ? "#e3d9c998" : "#75685550";
      g.fill(path);
    }
    const wash = g.createRadialGradient(
      r.x + r.w / 2,
      r.y + r.h / 2,
      30,
      r.x + r.w / 2,
      r.y + r.h / 2,
      r.w * 0.57,
    );
    wash.addColorStop(0, "#ffffff08");
    wash.addColorStop(1, "#0a1a333d");
    g.fillStyle = wash;
    g.fill(path);
    g.lineWidth = 72;
    g.strokeStyle = "#0b1a321c";
    g.stroke(path);
    r.poly.forEach((p, j) =>
      edge(g, m, f, p, r.poly[(j + 1) % 8], j === 0 ? 55 : 30),
    );

    const { x, y, w, h } = r,
      col =
        m.id === 2
          ? lamps[i]
          : m.id
            ? hues[i]
            : [hues[0], hues[3], hues[8], hues[5], hues[6], hues[7]][i];
    if (m.id) {
      g.fillStyle = col + "31";
      g.fill(path);
    }
    // Inlaid wayfinding and light strips. Openings follow the same floor union as movement.
    for (const [u, v, dir] of [
      [x + w / 2, y, 1],
      [x + w / 2, y + h, -1],
    ]) {
      const sy = v + dir * 48;
      if (!m.floor(u, v - dir * 6)) {
        g.fillStyle = col;
        g.shadowColor = col;
        g.shadowBlur = 14;
        g.fillRect(u - 61, sy, 122, 5);
        g.shadowBlur = 0;
      }
    }
    trim(g, m, r, i, col, art);
    if (m.id === 1 && i === 9) {
      for (const v of [y + 242, y + h - 235]) {
        g.drawImage(art.sill, x + 64, v, w - 128, 46);
        for (const u of [x + 48, x + w - 59]) {
          g.fillStyle = col;
          g.fillRect(u, v, 10, 43);
        }
      }
      for (const v of [y + 375, y + 695]) {
        g.strokeStyle = "#a2fafa92";
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(x + w / 2 - 34, v);
        g.lineTo(x + w / 2, v - 19);
        g.lineTo(x + w / 2 + 34, v);
        g.stroke();
      }
    }
    if ((!m.id && i === 3) || (m.id === 1 && [1, 5, 7].includes(i)))
      g.drawImage(art.loom, x + w - 290, y + 5, 170, 58);
    if (!m.id && i === 3) g.drawImage(art.gauges, x + 188, y + 5, 143, 66);
    if (!m.id && i === 5) g.drawImage(art.chill, x + 145, y + 6, 260, 94);
    if (m.id === 1 && [1, 2, 3, 4, 5, 7, 8].includes(i)) {
      g.fillStyle = col + "b0";
      g.fillRect(x + w * 0.27, y + h - 36, w * 0.46, 5);
      g.drawImage(art["hall-wall"], x + w * 0.35, y + h - 26, w * 0.3, 25);
    }
    if (m.id === 1 && [0, 6].includes(i))
      g.drawImage(art.loom, x + w - 257, y + 6, 146, 48);
    if (m.id === 2) {
      g.fillStyle = col + "ad";
      for (let j = 0; j < 6; j++)
        g.fillRect(x + w - 218 + j * 19, y + h - 47, 12, 6);
      if ([0, 1, 2, 6, 11].includes(i))
        g.drawImage(art.loom, x + w * 0.4, y + 6, 200, 48);
      if ([4, 7, 9, 10, 13].includes(i))
        g.drawImage(art.info, x + w * 0.35, y + 4, w * 0.3, 45);
      if ([2, 6, 9].includes(i)) {
        g.strokeStyle = col + "6c";
        g.lineWidth = 4;
        g.setLineDash([28, 13]);
        g.strokeRect(x + 95, y + 102, w - 190, h - 203);
        g.setLineDash([]);
      }
    }
    // Draw the threshold on the room side of each walkable transition
    sills(g, m, r, x, y, w, h);
    for (const {
      id,
      key,
      p: [x, y],
      w,
      h,
    } of r.items) {
      const image = art[key || sprites[id]];
      if (
        !image ||
        !hit(x - w / 2 - 32, y - h / 2 - 32, x + w / 2 + 32, y + h / 2 + 32)
      )
        continue;
      g.save();
      g.translate(x, y);
      mounting(g, key, w, h, col, id);
      g.shadowColor = "#07142aac";
      g.shadowBlur = 11;
      g.shadowOffsetY = 10;
      if (id === "L4") {
        for (let k = -0.5; k <= 0.5; k++)
          g.drawImage(image, (k * w) / 2 - w / 4, -h / 2, w / 2, h);
      } else if (key === "bed") {
        g.drawImage(image, -w / 2, -h / 2, w, h);
      } else g.drawImage(image, -w / 2, -h / 2, w, h);
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
      cargoSeal(g, key, w, h, id);
      g.restore();
    }
    g.restore();
  });
}
export function transfers(c, m, actors, view) {
  const visible = (x, y, pad = 85) =>
    !view ||
    (Math.abs(x - view[0]) < view[2] / 2 + pad &&
      Math.abs(y - view[1]) < view[3] / 2 + pad + 45);
  if (m.id !== 2) return;
  for (const [i, pair] of m.links.entries()) {
    if (i < 3) {
      for (const [x, y] of pair) {
        if (!visible(x, y)) continue;
        c.drawImage(art.ladder, x - 58, y - 45, 116, 90);
        c.fillStyle = "#ffdd81";
        for (const sign of [-1, 1])
          c.fillRect(x + sign * 61 - 2, y - 24, 4, 48);
      }
      continue;
    }
    const [[left, y], [right]] = pair;
    if (!visible((left + right) / 2, y, (right - left) / 2 + 115)) continue;
    c.save();
    for (const dy of [-36, 36]) {
      c.fillStyle = "#42536b";
      c.fillRect(left, y + dy - 5, right - left, 10);
      c.fillStyle = "#8ae7fc";
      c.fillRect(left, y + dy - 1, right - left, 2);
    }
    for (const x of [left, right])
      c.drawImage(art.sill, x - 54, y - 20, 108, 40);
    const rider = Array.from(actors.values()).find((q) => q.lift);
    const u = rider
      ? Math.max(left, Math.min(right, rider.x))
      : (left + right) * 0.5;
    c.drawImage(art.shuttle, u - 99, y - 54, 198, 108);
    c.fillStyle = rider ? "#ffda70" : "#98fff1";
    c.fillRect(u - 36, y - 49, 72, 4);
    c.restore();
  }
}

// Doorway runs are static across tiles. Reuse the geometry, never cache door state.
const openings = new WeakMap();
function sills(g, m, room, x, y, w, h) {
  let cuts = openings.get(room);
  if (!cuts) {
    cuts = [];
    for (const [u, v, d, e] of [
      [x, y, 1, 0],
      [x + w, y, 0, 1],
      [x + w, y + h, -1, 0],
      [x, y + h, 0, -1],
    ]) {
      let start = null,
        limit = d ? w : h;
      for (let n = 12; n <= limit + 5; n += 4) {
        let a = u + n * d,
          b = v + n * e,
          open =
            n < limit - 10 &&
            m.floor(a + e * 9, b - d * 9) &&
            m.floor(a - e * 28, b + d * 28);
        if (open && start === null) start = n;
        if (!open && start !== null) {
          if (n - start > 74) {
            cuts.push([
              u + start * d,
              v + start * e,
              Math.atan2(e, d),
              n - start,
            ]);
          }
          start = null;
        }
      }
    }
    openings.set(room, cuts);
  }
  for (const [u, v, angle, length] of cuts) {
    g.save();
    g.translate(u, v);
    g.rotate(angle);
    g.drawImage(art.sill, 0, -3, length, 30);
    g.fillStyle = "#affff2";
    for (const a of [5, length - 23]) g.fillRect(a, 21, 18, 4);
    g.restore();
  }
}
