import { rooms } from "../maps/pilot.js";
const finishes = ["lounge", "clinic", "power", "hall"];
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
const art = {};
export const assetsReady = Promise.all(
  [
    ...new Set([
      ...Object.values(sprites),
      "vent",
      ...finishes,
      ...finishes.map((f) => f + "-wall"),
    ]),
  ].map((name) => {
    const path = "assets/pilot13/" + name + ".webp",
      i = (art[name] = new Image());
    i.src = window.art?.[path] || path;
    return i.decode();
  }),
);
export const upgraded = (m) =>
  m.id === 0 && !m.fullArt && location.hash !== "#before";
export function grate(c, x, y) {
  c.drawImage(art.vent, x - 42, y - 24, 84, 48);
}
function tile(c, k) {
  let pattern = c.createPattern(art[k], "repeat");
  pattern.setTransform(new DOMMatrix().scale(0.72));
  return pattern;
}
function edge(c, m, f, [x, y], [a, b], height) {
  const l = Math.hypot(a - x, b - y),
    u = (a - x) / l,
    v = (b - y) / l;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(v, u));
  c.beginPath();
  // Clip the bulkhead at the mouth of every adjoining floor.
  for (let i = 0; i < l; i += 2)
    if (!m.floor(x + u * i + v * 3, y + v * i - u * 3))
      c.rect(i, 0, 2.1, height);
  c.clip();
  const count = Math.max(1, Math.round(l / 260));
  for (let i = 0; i < count; i++)
    c.drawImage(art[f + "-wall"], (l * i) / count, 0, l / count + 1, height);
  c.restore();
}
function corridor(c, m) {
  c.save();
  const mask = new Path2D();
  mask.rect(0, 0, m.w, m.h);
  for (const i of [2, 4, 5]) {
    const [x, y, a, b] = m.regions[i];
    mask.rect(x, y, a - x, b - y);
  }
  c.clip(mask, "evenodd");
  const sides = [];
  for (const [i, line] of m.paths.entries()) {
    if (i === 3) continue;
    const radius = m.widths[i] * m.k;
    for (let n = 2; n < line.length; n += 2) {
      const [x, y] = m.point(...line.slice(n - 2, n)),
        [a, b] = m.point(...line.slice(n, n + 2)),
        l = Math.hypot(a - x, b - y),
        dx = ((b - y) * radius) / l,
        dy = ((x - a) * radius) / l;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(a, b);
      c.lineWidth = 2 * radius;
      c.lineCap = "round";
      c.strokeStyle = tile(c, "hall");
      c.stroke();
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
let layer;
export function interior(c, m) {
  if (!layer) {
    layer = document.createElement("canvas");
    layer.width = 3200;
    layer.height = 2830;
    const g = layer.getContext("2d");
    corridor(g, m);
    rooms.forEach((r, i) => {
      const f = finishes[i],
        path = new Path2D("M" + r.poly.map((t) => t.join(",")).join("L") + "Z");
      g.save();
      g.clip(path);
      g.fillStyle = tile(g, f);
      g.fill(path);
      g.lineWidth = 72;
      g.strokeStyle = "#0b1a321c";
      g.stroke(path);
      r.poly.forEach((p, j) =>
        edge(g, m, f, p, r.poly[(j + 1) % 8], j === 0 ? 55 : 30),
      );
      for (const {
        id,
        p: [x, y],
        w,
        h,
      } of r.items) {
        const image = art[sprites[id]];
        if (!image) continue;
        g.save();
        g.translate(x, y);
        g.shadowColor = "#07142aac";
        g.shadowBlur = 11;
        g.shadowOffsetY = 10;
        if (id === "F1" || id === "F2") {
          g.save();
          g.beginPath();
          g.roundRect(-w / 2, -h / 2, w, h, 20);
          g.clip();
          g.fillStyle = tile(g, "hall");
          g.fillRect(-w / 2, -h / 2, w, h);
          g.lineWidth = 12;
          g.strokeStyle = "#27334a";
          g.stroke();
          g.restore();
          g.drawImage(art["clinic-wall"], -w / 2, -h / 2, w, h * 0.17);
          g.drawImage(image, -w / 2, -h * 0.39, w, h * 0.89);
        } else if (id === "L4") {
          for (let k = -1; k <= 1; k++)
            g.drawImage(image, (k * w) / 3 - w / 6, -h / 2, w / 3, h);
        } else g.drawImage(image, -w / 2, -h / 2, w, h);
        g.restore();
      }
      g.restore();
    });
  }
  c.drawImage(layer, 0, 0);
}
