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
function suit(x, y, size, face, color, steps, t) {
  c.save();
  c.translate(x, y);
  c.scale(face * size, size);
  const stride = Math.sin(steps / 13) * 6;
  for (const side of [-1, 1]) {
    const foot = side * stride;
    box(side * 9 - 7 + foot, 6 - Math.max(0, foot), 16, 17, 6, color, 3);
    box(side * 9 - 7 + foot, 17 - Math.max(0, foot), 17, 6, 3, "#41466b", 2);
  }
  c.translate(0, -Math.abs(stride) * 0.45 + Math.sin(t * 2));
  box(-25, -13, 18, 27, 6, "#67719a", 3);
  box(-25, -8, 9, 14, 3, "#fdb853", 2);
  box(-15, -13, 32, 28, 10, color, 3);
  box(-12, -4, 25, 9, 3, "#f6f5ef", 2);
  box(0, -3, 6, 6, 1, "#10cbbe");
  for (const side of [-1, 1])
    oval(side * 18, 5 + side * stride, 6, 8, color, 2.5);
  box(-16, -43, 3, 16, 1, ink);
  oval(-15, -43, 4, 4, "#ffcf41", 2);
  oval(0, -18, 24, 21, color, 3);
  box(-11, -32, 34, 27, 12, "#e6e9ee", 2.5);
  const g = c.createLinearGradient(0, -29, 0, -7);
  g.addColorStop(0, "#60eaff");
  g.addColorStop(0.45, "#2760a6");
  g.addColorStop(1, "#111838");
  box(-8, -29, 29, 21, 10, g, 2);
  oval(2, -24, 5, 2, "#ffffffcc");
  oval(10, -24, 1.6, 1.6, "white");
  oval(-18, -17, 7, 9, "#dce3f0", 2);
  oval(-18, -17, 4, 5, color, 1.6);
  c.restore();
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
    suit(0, 0, u * s, -1, colors[i], t * 18, t);
    c.restore();
  }
}
function deck(m) {
  box(-22, -22, m.w + 44, m.h + 44, 28, "#687899", 9);
  for (const [x, y, w, h, name] of m.rooms) {
    box(x, y, w, h, 8, "#242e50");
    for (let i = 0; i < w; i += 90)
      for (let j = 0; j < h; j += 80) {
        const a = Math.min(90, w - i),
          b = Math.min(80, h - j);
        box(x + i + 1, y + j + 1, a - 2, b - 2, 6, "#414d6b");
        box(x + i + 6, y + j + 5, a - 12, 2, 1, "#5d6985");
        oval(x + i + 9, y + j + 11, 2, 2, "#242c47");
      }
    for (const side of [-1, 1])
      box(x + w / 2 + side * 136 - 3, y + 32, 6, h - 64, 3, "#87a1c344");
    label(name, x + w / 2, y + 51, 23, "#c3dcfa");
    for (let j = -1; j <= 1; j++)
      box(x + w / 2 + j * 90 - 37, y + 7, 74, 7, 3, "#85efff");
  }
  if (m.rooms.length === 1) {
    c.save();
    c.translate(...m.spawn);
    for (const r of [160, 174, 208]) {
      c.strokeStyle = r === 174 ? "#9dabc3" : "#202d49";
      c.lineWidth = r === 174 ? 4 : 9;
      c.setLineDash(r === 208 ? [18, 16] : []);
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.setLineDash([]);
    label("D E C K    /    0 2", 0, 130, 18, "#b2c7e0");
    for (const side of [-1, 1]) {
      box(side * 294 - 15, -102, 30, 204, 12, "#172440", 4);
      for (let y = -88; y < 100; y += 36)
        box(side * 294 - 7, y, 14, 22, 4, "#6de9ed");
    }
    c.restore();
  }
  for (const [x, y, w, h] of m.walls) {
    box(x, y, w, h, 7, "#222943", 3);
    box(x + 3, y + 2, w - 6, h - 7, 5, "#7484a6");
    if (w < 45 || h < 45) continue;
    box(x + 9, y + 8, w - 18, h - 25, 6, "#2c3755", 3);
    for (let i = 15; i < w - 22; i += 23)
      box(x + i, y + 13, 12, h - 37, 4, "#536385");
    box(x + w / 2 - 27, y + h / 2 - 14, 54, 24, 6, ink);
    box(x + w / 2 - 20, y + h / 2 - 8, 40, 10, 4, "#63efdc");
    for (let i = 14; i < w - 15; i += 22)
      box(x + i, y + h - 12, 12, 5, 1, "#ffce5f");
  }
}
let cached, layer;
export function draw(t, actors, me, playing, map) {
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
  if (!actors.size || map) space(w, h, t);
  else {
    c.fillStyle = "#090f28";
    c.fillRect(0, 0, w, h);
  }
  const self = actors.get(me);
  if (!self) return title(w, h, t);
  const m = world(playing);
  const z = map
    ? Math.min((w * 0.86) / m.w, (h * 0.64) / m.h)
    : Math.max(0.52, Math.min(w / 920, h / 560));
  c.translate(w / 2, h * 0.53);
  c.scale(z, z);
  c.translate(map ? -m.w / 2 : -self.x, map ? -m.h / 2 : -self.y);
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
    suit(p.x, p.y, 1, p.face, colors[p.color], p.steps, t);
    label(p.name, p.x, p.y - 54, 16, p === self ? "#ffe36a" : "white");
  }
}
