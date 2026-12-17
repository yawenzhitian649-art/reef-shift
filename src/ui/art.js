import { nameplates } from "./nameplates.js";
import { release, idle } from "./tiles15.js";
import {
  interior,
  art,
  transfers,
  assetsReady,
  upgraded,
  grate,
} from "./deck14.js";
import { pilot } from "./pilot.js";
import { colors as suitColors } from "../core/room.js";
import { thresholds } from "./thresholds.js";
import { marks } from "./equipment.js";
import { shade } from "./sight.js";
import { lounge, clearLounge } from "./lounge.js";
import { installArt } from "../maps/artwork.js";
import { maps } from "../maps/approved.js";
const sheets = [null, null, "03_approved_art_ui", "04_character_reference"].map(
  (n) => {
    if (!n) return null;
    let i = new Image();
    let path = "docs/design/reference/" + n + ".png";
    i.src = window.art?.[path] || path;
    return i;
  },
);
const make = (w, h) => {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a.getContext("2d");
};
const cache = new Map();
export function actor(c, p, color) {
  const ci = suitColors.indexOf(color);
  if (ci >= 0 && art.crew?.naturalWidth && art.crew.complete) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.face, 1);
    c.drawImage(
      art.crew,
      ci * 224,
      (p.moving ? Math.floor(p.steps / 24) % 4 : 0) * 224,
      224,
      224,
      -56,
      -96,
      112,
      112,
    );
    c.restore();
    return;
  }
  const frame = p.moving ? [1, 3, 2, 0][Math.floor(p.steps / 24) % 4] : 0,
    id = color + frame;
  if (!sheets[3].naturalWidth) return;
  if (!cache.has(id)) {
    let a = make(390, 445),
      x = frame % 2 ? 797 : 215,
      y = frame < 2 ? 63 : 580;
    a.drawImage(sheets[3], x, y, 390, 445, 0, 0, 390, 445);
    let im = a.getImageData(0, 0, 390, 445),
      d = im.data;
    for (let i = 0; i < d.length; i += 4)
      if (d[i] > d[i + 1] * 1.6 && d[i] > 45) {
        const x = ((i / 4) % 390) / 390,
          y = Math.floor(i / 1560) / 445;
        let v =
          (d[i] / 210) *
          (1.09 - 0.32 * y - 0.15 * x + 0.18 * Math.cos((x - 0.39) * 5));
        for (let j = 0; j < 3; j++)
          d[i + j] = parseInt(color.slice(1 + j * 2, 3 + j * 2), 16) * v;
      }
    // Limit glass reflections to original blue visor pixels. Alpha stays unchanged.
    for (let i = 0; i < d.length; i += 4) {
      const x = ((i / 4) % 390) / 390,
        y = Math.floor(i / 1560) / 445;
      if (
        im.data[i + 2] > im.data[i] + 20 &&
        y < 0.56 &&
        x > 0.4 &&
        d[i + 1] > 86
      ) {
        const l = (y - 0.2) / 0.34,
          shine = Math.max(0, 1 - Math.abs(x + y * 0.58 - 0.84) * 22);
        const gain = 0.66 + 0.48 * (1 - l) + shine * 0.32;
        d[i] = d[i] * gain + shine * 23;
        d[i + 1] = d[i + 1] * gain + 12;
        d[i + 2] = d[i + 2] * gain + 25;
      }
    }
    a.putImageData(im, 0, 0);
    let top = 445,
      bottom = 0;
    for (let i = 3; i < d.length; i += 4)
      if (d[i] > 100) {
        let row = Math.floor(i / 1560);
        top = Math.min(top, row);
        bottom = Math.max(bottom, row);
      }
    cache.set(id, [a.canvas, 0, top, 390, bottom - top + 1]);
  }
  c.save();
  c.translate(p.x, p.y);
  c.scale(p.face, 1);
  c.save();
  c.translate(3, 0);
  c.scale(1, 0.29);
  const penumbra = c.createRadialGradient(0, 0, 5, 0, 0, 49);
  penumbra.addColorStop(0, "#090e26c0");
  penumbra.addColorStop(1, "#11193600");
  c.fillStyle = penumbra;
  c.fillRect(-50, -50, 100, 100);
  c.restore();
  c.fillStyle = "#0b132753";
  c.beginPath();
  c.ellipse(0, 0, 36, 8, 0, 0, 7);
  c.fill();
  const sprite = cache.get(id),
    width = (90 * 390) / sprite[4];
  c.drawImage(...sprite, -width / 2, -90, width, 90);
  c.restore();
}
function prepare(m) {
  const [x, y, w, h] = m.crop,
    src = sheets[m.id === 2 ? 1 : 0],
    s = src.width / 900;
  const a = make(Math.round(w * s), Math.round(h * s));
  a.drawImage(src, -x * s, -y * s);

  const b = make(a.canvas.width, a.canvas.height);
  b.drawImage(a.canvas, 0, 0);
  b.scale(s, s);
  b.translate(-x, -y);
  // Replace only printed placards with strips sampled from adjoining flooring.
  for (const [, , , , name, u, v] of m.rooms.slice(0, m.locations.length)) {
    let width =
        ({
          ラウンジ: 45,
          エンジン室: 54,
          作業ハブ: 56,
          ブリッジ: 52,
          酸素室: 42,
        }[name] || 39) * (m.id === 2 ? 1.13 : 1),
      h = m.id === 2 ? 18 : 15;
    if (m.id === 2 && name === "エンジン室") width = 78;
    if (m.id === 2 && name === "ラウンジ") {
      width = 57;
      h = 20;
    }
    b.save();
    b.beginPath();
    b.roundRect(u - width / 2, v - h / 2, width, h, h * 0.37);
    b.clip();
    b.drawImage(
      src,
      (u - width / 2) * s,
      (v + h / 2 + 0.6) * s,
      width * s,
      1.5,
      u - width / 2,
      v - h / 2,
      width,
      h,
    );
    b.restore();
  }

  // Original vent markers are replaced at runtime by the visibility-controlled layer.
  m.grates = [];
  for (let [vx, vy] of m.markerPositions) {
    let w = m.id === 2 ? 17 : 14,
      h = m.id === 2 ? 11 : 9;
    m.grates.push([
      src,
      (vx - w / 2) * s,
      (vy - h / 2) * s,
      w * s,
      h * s,
      ...m.point(vx - w / 2, vy - h / 2),
      w * m.k,
      h * m.k,
    ]);
    b.drawImage(
      src,
      (vx - w / 2) * s,
      (vy - h / 2 - 2) * s,
      w * s,
      1,
      vx - w / 2,
      vy - h / 2,
      w,
      h,
    );
  }
  thresholds(b, m);
  // Foreground patches share the source pixels and independent collision coordinates.
  m.furniture = m.blocks.map(([l, t, r, d]) => {
    const tile = make(Math.ceil((r - l) * s), Math.ceil((d - t) * s));
    tile.drawImage(
      b.canvas,
      (l - x) * s,
      (t - y) * s,
      (r - l) * s,
      (d - t) * s,
      0,
      0,
      tile.canvas.width,
      tile.canvas.height,
    );
    b.clearRect(l + 1, t + 1, r - l - 2, d - t - 2);
    return [tile.canvas, ...m.point(l, t), (r - l) * m.k, (d - t) * m.k];
  });
  if (m.id === 2) {
    m.platform = make(140, 70);
    m.platform.drawImage(src, 447 * s, 206 * s, 70 * s, 35 * s, 0, 0, 140, 70);
    b.drawImage(src, 447 * s, 165 * s, 70 * s, 34 * s, 447, 206, 70, 35);
  }
  m.layer = b.canvas;
}
export const loaded = Promise.all([
  assetsReady,
  ...sheets.filter(Boolean).map((i) => i.decode()),
]).then(() => {
  maps.forEach((m) => {
    if (!upgraded(m)) prepare(m);
    installArt(m).catch((e) => console.error("仮背景を継続", e));
  });
  for (const [id, x, y, w, h, clip] of [
    ["settings", 838, 5, 58, 58, "circle(48%)"],
    ["map", 838, 70, 58, 58, "circle(48%)"],
    [
      "report",
      793,
      304,
      83,
      85,
      "polygon(0 47%,10% 36%,5% 20%,19% 21%,20% 4%,43% 14%,56% 1%,65% 14%,86% 4%,84% 23%,99% 32%,90% 48%,99% 66%,86% 73%,83% 96%,18% 96%,14% 68%)",
    ],
    [
      "use",
      787,
      403,
      99,
      89,
      "polygon(0 9%,5% 1%,95% 1%,100% 9%,55% 99%,45% 99%)",
    ],
  ]) {
    const a = make(w * 2, h * 2),
      s = sheets[2].width / 900;
    a.drawImage(sheets[2], x * s, y * s, w * s, h * s, 0, 0, w * 2, h * 2);
    let el = document.getElementById(id);
    el.style.backgroundImage = "url(" + a.canvas.toDataURL() + ")";
    el.style.clipPath = clip;
  }
});
function text(c, str, x, y, size) {
  c.font = "900 " + size + "px sans-serif";
  c.lineWidth = size * 0.2;
  c.lineJoin = "round";
  c.textAlign = "center";
  c.strokeStyle = "#101017";
  c.fillStyle = "white";
  c.strokeText(str, x, y);
  c.fillText(str, x, y);
}
let revision = 0;
export function warmDeck(m) {
  const ticket = ++revision;
  if (!m) return;
  loaded.then(() => {
    if (ticket !== revision || !upgraded(m)) return;
    const [x, y] = m.spawn,
      queue = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) {
        const u = x + 512 * i,
          v = y + 512 * j;
        if (u >= 0 && v >= 0 && u < m.w && v < m.h)
          queue.push([u, v, i * i + j * j]);
      }
    queue.sort((a, b) => a[2] - b[2]);
    function one() {
      if (ticket !== revision || !queue.length) return;
      const [u, v] = queue.shift();
      interior(null, m, u, v, 0, 0, false);
      if (queue.length) requestAnimationFrame(() => idle(one));
    }
    idle(one);
  });
}
export function scene(c, m, actors, p, w, h, map, t) {
  revision++;
  if (!m.layer && !upgraded(m)) return;
  const z = map ? Math.min(w / m.w, h / m.h) * 0.96 : Math.min(w, h) / 900;
  c.translate(w / 2, h / 2);
  c.scale(z, z);
  c.translate(map ? -m.w / 2 : -p.x, map ? -m.h / 2 : 42 - p.y);
  if (upgraded(m)) {
    interior(c, m, p.x, p.y - 42, w / z, h / z, map);
    transfers(c, m, actors, map ? null : [p.x, p.y, w / z, h / z]);
  } else {
    release();
    c.drawImage(m.layer, 0, 0, m.w, m.h);
    {
      for (const patch of m.furniture) c.drawImage(...patch);
      if (m.platform) {
        let rider = [...actors.values()].find((q) => q.lift);
        const x = rider ? Math.max(463, Math.min(501, rider.x / m.k)) : 482;
        c.drawImage(
          m.platform.canvas,
          (x - 35) * m.k,
          206 * m.k,
          70 * m.k,
          35 * m.k,
        );
      }
    }
    if (m.id === 0 && !m.fullArt) lounge(c, sheets[2]);
    else clearLounge();
    if (m.id === 0 && !m.fullArt) pilot(c, m);
  }
  if (map) {
    for (const [x, y, label] of p.power?.pins || [])
      text(c, label, x, y, 20 / z, "#ffe293");
    if (upgraded(m)) {
      for (const [x, y] of m.vents) grate(c, x, y);
    } else for (const old of m.grates) c.drawImage(...old);
    for (const r of m.rooms.slice(0, m.locations.length)) {
      const [x, y] = m.point(r[5], r[6]);
      const size = Math.min(20 / z, m.k * 9),
        width = (r[4].length + 0.8) * size;
      c.fillStyle = "#101018d9";
      c.strokeStyle = "white";
      c.lineWidth = 1 / z;
      c.beginPath();
      c.roundRect(
        x - width / 2,
        y - size * 0.77,
        width,
        size * 1.54,
        size * 0.55,
      );
      c.fill();
      c.stroke();
      text(c, r[4], x, y + size * 0.36, size);
    }
    c.fillStyle = "#ff5246";
    c.strokeStyle = "white";
    c.lineWidth = 2 / z;
    c.beginPath();
    marks(c, m, p, z, true);
    c.beginPath();
    c.arc(p.x, p.y, 7 / z, 0, 7);
    c.fill();
    c.stroke();
    return;
  }
  const reserved = marks(c, m, p, z, false);
  const onScreen = (x, y) =>
    Math.abs(x - p.x) < w / (2 * z) + 115 &&
    Math.abs(y - p.y + 42) < h / (2 * z) + 140;
  const canSee = (x, y) =>
    onScreen(x, y) &&
    Math.hypot(x - p.x, y - p.y) < (p.vision || 810) &&
    m.visible(p.x, p.y, x, y);
  for (const [x, y] of m.vents)
    if (canSee(x, y))
      if (upgraded(m)) grate(c, x, y);
      else c.drawImage(sheets[2], 605, 177, 61, 39, x - 34, y - 20, 68, 40);
  for (const body of p.bodies || []) {
    if (!onScreen(body.x, body.y)) continue;
    c.save();
    c.translate(body.x, body.y);
    c.rotate(-Math.PI / 2);
    actor(c, { x: 0, y: 40, face: 1, color: body.color }, body.tint);
    c.restore();
  }
  if (p.wave && t - p.wave.time < (p.wave.duration || 1)) {
    c.beginPath();
    c.arc(
      p.wave.x,
      p.wave.y,
      (Math.max(0, t - p.wave.time) * p.wave.range) / (p.wave.duration || 1),
      0,
      7,
    );
    c.strokeStyle = "cyan";
    c.lineWidth = 3;
    c.stroke();
  }
  for (const [x, y, label] of p.power?.pins || [])
    text(c, label, x, y, 38, "#ffe293");
  for (const q of p.power?.ghosts || []) {
    actor(c, { ...q, face: 1 }, suitColors[q.color]);
    text(c, q.name, q.x, q.y - 101, 26);
  }
  shade(c, m, p);
  const seen = [];
  for (let q of [...actors.values()].sort((a, b) => a.y - b.y))
    if (q === p || (!q.target.hidden && canSee(q.x, q.y))) {
      c.save();
      if (q.ghost) c.globalAlpha = 0.55;
      actor(c, q, q.tint);
      seen.push(q);
      c.restore();
    }
  nameplates(c, seen, p, 26, 110, reserved);
  let g = c.createRadialGradient(
    p.x,
    p.y,
    (p.vision || 810) * 0.32,
    p.x,
    p.y,
    (p.vision || 810) * 1.086,
  );
  g.addColorStop(0, "#05071500");
  g.addColorStop(1, "#040614bf");
  c.fillStyle = g;
  c.fillRect(0, 0, m.w, m.h);
}
