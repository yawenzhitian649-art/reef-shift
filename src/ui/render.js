import { titleBackdrop, initializeTheme } from "./theme.js";
initializeTheme();
import { nameplates } from "./nameplates.js";
import { actor, scene } from "./art.js";
import { maps } from "../maps/approved.js";
import { world } from "../maps/ship.js";
import { colors } from "../core/room.js";
const canvas = document.querySelector("canvas");
let c = canvas.getContext("2d");
const ink = "#0c1027";
function box(x, y, w, h, r, fill, line = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
  if (line) {
    c.strokeStyle = ink;
    c.lineWidth = line;
    c.stroke();
  }
}
function oval(x, y, w, h, fill, line = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
  if (line) {
    c.strokeStyle = ink;
    c.lineWidth = line;
    c.stroke();
  }
}
function label(text, x, y, size, color = "white") {
  c.textAlign = "center";
  c.font = "900 " + size + "px system-ui";
  c.lineWidth = 4;
  c.strokeStyle = ink;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
function space(w, h, t) {
  const g = c.createRadialGradient(
    0.72 * w,
    0.42 * h,
    0,
    0.72 * w,
    0.42 * h,
    w * 0.8,
  );
  g.addColorStop(0, "#524694");
  g.addColorStop(0.45, "#201b52");
  g.addColorStop(1, "#060920");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 1; i < 200; i++) {
    const x = (i * 347.739 + t * ((i % 4) + 1)) % w,
      y = (i * i * 177.135) % h;
    c.globalAlpha = 0.66 + 0.3 * Math.sin(i + t);
    oval(x, y, (i % 3) * 0.54 + 0.4, (i % 3) * 0.54 + 0.4, "#f0ffff");
    if (i % 18 === 0) {
      box(x - 5, y - 0.6, 10, 1.2, 0, "white");
      box(x - 0.6, y - 5, 1.2, 10, 0, "white");
    }
  }
  c.globalAlpha = 1;
}
function title(w, h, t) {
  if (titleBackdrop(c, w, h, t)) return;
  const u = Math.min(w / 1000, h / 620);
  c.save();
  c.translate(w * 0.73, h * 0.46);
  c.scale(u, u);
  c.rotate(-0.32);
  const g = c.createLinearGradient(0, -168, 0, 168);
  g.addColorStop(0, "#fff3ad");
  g.addColorStop(0.16, "#ffac66");
  g.addColorStop(0.55, "#ef5983");
  g.addColorStop(1, "#532777");
  oval(0, 0, 172, 172, g);
  c.save();
  c.beginPath();
  c.arc(0, 0, 172, 0, 7);
  c.clip();
  for (let j = 0; j < 7; j++)
    oval(-10, -124 + j * 45, 215, 6 + (j % 3) * 4, "#ffdbac35");
  oval(75, 71, 187, 188, "#39145852");
  c.restore();
  for (const r of [273, 292, 300]) {
    c.beginPath();
    c.ellipse(0, 0, r, 45, 0, -0.94, 4.08);
    c.lineWidth = r === 273 ? 14 : 3;
    c.strokeStyle = "#fad5bef0";
    c.stroke();
  }
  c.restore();
  for (const [x, y, s, a, i] of [
    [0.54, 0.28, 1.4, -0.5, 1],
    [0.89, 0.31, 1.15, 0.6, 4],
    [0.71, 0.66, 3.08, 0.19, 2],
  ]) {
    c.save();
    c.translate(w * x, h * y + Math.sin(t + i) * 10);
    c.rotate(a + 0.08 * Math.sin(t));
    c.scale(u * s, u * s);
    actor(c, { x: 0, y: 40, face: -1, color: i }, colors[i]);
    c.restore();
  }
}
function deck(m) {
  const rail = "#162037",
    steel = "#738299",
    ice = "#9bfff2",
    gold = "#ffc764";
  box(-22, -22, 1484, 1004, 42, steel, 10);
  box(-6, -6, 1452, 972, 26, rail, 6);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 16; i++) {
      const x = i * 90,
        y = j * 80;
      box(x + 1, y + 1, 88, 78, 5, (i + j) % 3 ? "#506079" : "#53647d");
      box(x + 5, y + 3, 80, 2, 1, "#77869d");
      for (let k of [9, 81]) oval(x + k, y + 9, 2, 2, "#303c55");
    }
  // Inlaid guidance strips and numbered boarding circle
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      box(720 + side * (254 + i * 7), 120, 3, 720, 1, i ? gold : rail);
    for (let y of [352, 592]) {
      box(720 + side * 480 - 207, y, 414, 13, 6, rail);
      for (let j = -5; j <= 5; j++)
        box(720 + side * 480 + j * 36 - 12, y + 3, 24, 6, 3, ice);
    }
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(720 + side * (275 + i * 40), 480);
      c.scale(side, 1);
      c.fillStyle = "#9eafc1";
      c.fill(new Path2D("M0 -24L14 0L0 24H10L24 0L10 -24Z"));
      c.restore();
    }
  }
  for (let r of [210, 201, 184, 151]) {
    c.beginPath();
    c.arc(720, 480, r, 0, 7);
    c.lineWidth = r === 184 ? 15 : 5;
    c.strokeStyle = r === 201 ? gold : r === 151 ? "#8594ab" : rail;
    c.setLineDash(r === 184 ? [20, 12] : []);
    c.stroke();
  }
  c.setLineDash([]);
  label("O R B I T    /    0 9", 720, 362, 17, "#dcebf4");
  label("搭 乗 デ ッ キ", 720, 604, 18, "#edf6ff");
  for (const [x, y, w, h] of m.walls) {
    box(x - 3, y + 9, w + 6, h, 15, "#151d3266");
    box(x, y, w, h, 13, "#334259", 6);
    box(x + 3, y + 2, w - 6, h - 17, 11, steel, 3);
    if (h === 110) {
      // Paired folded seats and side restraints
      for (let a = 0; a < 3; a++) {
        const u = x + 9 + a * 69;
        box(u, y + 6, 64, 80, 12, rail, 3);
        box(u + 6, y + 10, 52, 42, 10, "#36868e", 3);
        box(u + 9, y + 12, 46, 11, 5, "#83d3cf");
        box(u + 5, y + 53, 54, 25, 8, "#60b0b4", 3);
        for (let b of [11, 43]) {
          box(u + b, y + 26, 10, 39, 4, "#23394c");
          box(u + b, y + 53, 10, 8, 2, gold);
        }
      }
    } else if (w === 220) {
      box(x + 9, y + 8, w - 18, 52, 8, rail, 4);
      for (let i = 0; i < 9; i++)
        box(
          x + 18 + i * 21,
          y + 40 - ((i * 13) % 25),
          10,
          10 + ((i * 13) % 25),
          3,
          i === 6 ? gold : ice,
        );
    } else {
      box(x + 11, y + 10, w - 22, 67, 6, "#d78b3d", 4);
      for (let i of [23, 85]) box(x + i, y + 6, 16, 79, 4, "#394860", 3);
      label("09", x + 61, y + 53, 23);
    }
    for (let i = 15; i < w - 10; i += 23)
      box(x + i, y + h - 11, 13, 5, 2, gold);
  }
}
let cached, layer;
export function draw(t, actors, me, playing, map, mapId) {
  const w = innerWidth,
    h = innerHeight,
    d = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.floor(w * d) ||
    canvas.height !== Math.floor(h * d)
  ) {
    canvas.width = w * d;
    canvas.height = h * d;
  }
  c.setTransform(d, 0, 0, d, 0, 0);
  if (!playing || map) space(w, h, t);
  else {
    c.fillStyle = "#090f28";
    c.fillRect(0, 0, w, h);
  }
  const self = actors.get(me);
  if (!self) return title(w, h, t);
  if (playing) return scene(c, maps[mapId], actors, self, w, h, map, t);
  const m = world(playing);
  const z = map
    ? Math.min((w * 0.86) / m.w, (h * 0.64) / m.h)
    : Math.max(0.46, Math.min(w / 1260, h / 850));
  c.translate(w / 2, h * 0.53);
  c.scale(z, z);
  c.translate(
    -720 + (map ? 0 : (720 - self.x) * 0.71),
    -480 + (map ? 0 : (480 - self.y) * 0.71),
  );
  if (m !== cached) {
    layer = document.createElement("canvas");
    layer.width = m.w + 80;
    layer.height = m.h + 80;
    const old = c;
    c = layer.getContext("2d");
    c.translate(40, 40);
    deck(m);
    c = old;
    cached = m;
  }
  c.drawImage(layer, -40, -40);
  if (map)
    for (const [x, y, a, b, n] of m.rooms)
      label(n, x + a / 2, y + b / 2, 14 / z);
  if (self.wave && t - self.wave.time < 1) {
    const age = Math.max(0, t - self.wave.time);
    c.strokeStyle = "rgba(100,255,215," + (1 - age) + ")";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(self.wave.x, self.wave.y, age * self.wave.range, 0, 7);
    c.stroke();
  }
  for (const p of [...actors.values()].sort((a, b) => a.y - b.y)) {
    if (map) {
      oval(p.x, p.y, 7 / z, 7 / z, colors[p.color], 2 / z);
      continue;
    }
    oval(p.x, p.y + 19, 28, 9, p === self ? "#89ffee90" : "#0c102799");
    actor(c, { ...p, y: p.y + 20 }, colors[p.color]);
  }
  if (!map) nameplates(c, [...actors.values()], self, 18, 85);
}
