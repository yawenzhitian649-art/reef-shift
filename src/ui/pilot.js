import { rooms } from "../maps/pilot.js";
const cache = new Map(),
  ink = "#15263a";
function kit(c) {
  function paint(fill, width) {
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = width;
    c.strokeStyle = ink;
    if (width) c.stroke();
  }
  function box(x, y, w, h, color, r = 6, line = 3) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(color, line);
  }
  function oval(x, y, w, h, color, line = 4) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 7);
    paint(color, line);
  }
  function panel(x, y, w, h, color) {
    box(x, y, w, h, "#31435b", 12, 6);
    box(x + 4, y + 4, w - 8, h - 15, color, 9);
    box(x + 9, y + 7, w - 18, 4, "#ffffff90", 2, 0);
  }
  return { box, oval, panel };
}
export const parts = {
  floor(c, r) {
    const { box } = kit(c),
      power = r.code === "S04",
      med = r.code === "S02";
    box(0, 0, r.w, r.h, "#42546a", 0, 0);
    for (let y = 0; y < r.h; y += 88)
      for (let x = 0; x < r.w; x += 88) {
        box(
          x + 1,
          y + 1,
          86,
          86,
          power ? "#708499" : med ? "#b7ced4" : "#97adbf",
          5,
          0,
        );
        box(x + 4, y + 3, 80, 3, "#ffffff55", 1, 0);
        box(x + 4, y + 82, 80, 4, "#14293d30", 1, 0);
        for (const a of [7, 78]) box(x + a, y + 9, 3, 3, "#26364770", 1, 0);
        if (power && (x / 88 + y / 88) % 3 === 0)
          for (let i = 0; i < 6; i++)
            box(x + 19, y + 20 + i * 9, 50, 4, "#51657b", 2, 0);
      }
    if (power)
      for (let i = 0; i < 26; i++)
        box(27 + i * 32, 516, 22, 10, "#ffcb58", 1, 1);
  },
  wall(c, r, m) {
    const { box } = kit(c);
    for (let i = 0; i < 8; i++) {
      const [x, y] = r.poly[i],
        [a, b] = r.poly[(i + 1) % 8],
        len = Math.hypot(a - x, b - y),
        u = (a - x) / len,
        v = (b - y) / len;
      c.save();
      c.translate(x - r.x, y - r.y);
      c.rotate(Math.atan2(v, u));
      for (let s = 0; s < len; s += 8) {
        if (m.floor(x + u * s + v * 6, y + v * s - u * 6)) continue;
        box(s, 0, 8, 24, ink, 0, 0);
        box(s, 3, 8, 16, "#425674", 0, 0);
        box(s, 4, 8, 4, "#94acc4", 0, 0);
        if (s % 96 < 32)
          box(s, 13, 8, 4, r.code === "S04" ? "#ffc54b" : "#7bffff", 0, 0);
      }
      c.restore();
    }
  },
  bed(c, w, h) {
    const { panel, box } = kit(c);
    panel(3, 3, w - 6, h - 6, "#648aa3");
    panel(13, 12, w - 26, h - 32, "#d5ecec");
    panel(29, 29, w - 58, h * 0.23, "#f3fafa");
    panel(18, h * 0.38, w - 36, h * 0.56, "#4daab4");
    box(24, h * 0.39, w - 48, 16, "#99e3db");
    box(w / 2 - 10, h * 0.68 - 32, 20, 64, "#edfffa", 4, 0);
    box(w / 2 - 32, h * 0.68 - 10, 64, 20, "#edfffa", 4, 0);
    for (let i = 0; i < 4; i++)
      box(w - 16, 32 + i * 20, 10, 12, i ? "#80f5d6" : "#ffa752", 2, 1);
  },
  rack(c, w, h) {
    const { panel, box, oval } = kit(c);
    panel(4, 4, w - 8, h - 8, "#465970");
    for (let i = 0; i < 4; i++) {
      const x = 16 + 156 * i;
      panel(x, 20, 148, 365, "#8493a2");
      panel(x + 10, 32, 128, 95, ink);
      for (let j = 0; j < 6; j++) {
        box(x + 20 + j * 17, 53, 9, 50, "#274452", 2, 1);
        box(
          x + 20 + j * 17,
          92 - ((i + j) % 4) * 11,
          9,
          11,
          j % 2 ? "#efb545" : "#64ebde",
          1,
          0,
        );
      }
      for (let j = 0; j < 3; j++) {
        panel(x + 14, 137 + j * 70, 120, 66, "#485567");
        oval(x + 39, 163 + j * 70, 11, 11, j === i ? "#f86847" : "#79e0b7");
        box(x + 69, 154 + j * 70, 49, 19, "#f2b34b");
      }
      for (let j = 0; j < 3; j++)
        box(x + 20 + j * 38, 380, 15, 31, "#c58930", 2);
    }
  },
  table(c, w, h, key) {
    const { oval, panel } = kit(c),
      x = w / 2,
      y = h / 2;
    oval(x, y, x - 4, y - 4, "#283d53", 7);
    oval(x, y - 9, x - 9, y - 14, "#598298");
    oval(x, y - 13, x - 16, y - 21, "#d2c6ac");
    if (key === "L1") {
      panel(x - 72, y - 66, 144, 118, "#3f6173");
      oval(x, y - 14, 46, 35, "#852943");
      oval(x, y - 23, 39, 29, "#ff6256");
      oval(x - 7, y - 33, 17, 6, "#ffb99b", 0);
    } else {
      panel(x - 94, y - 51, 99, 67, "#7baeb6");
      oval(x - 67, y - 24, 16, 14, "#f7f6e0");
      panel(x + 46, y - 15, 34, 41, "#fff6db");
    }
  },
  seat(c, w, h) {
    const { panel } = kit(c);
    panel(2, 2, w - 4, h - 4, "#324c67");
    for (let i = 0; i < 4; i++)
      panel(6 + (i * w) / 4, 6, w / 4 - 12, h - 15, "#4ab1bc");
  },
  plant(c, w, h) {
    const { oval, panel } = kit(c);
    panel(4, 4, w - 8, h - 8, "#bdc5bb");
    for (let i = 0; i < 5; i++)
      oval(
        16 + i * 16,
        i % 2 ? 18 : 31,
        12,
        15,
        i % 2 ? "#6eb949" : "#489558",
        2,
      );
  },
  terminal(c, w, h) {
    const { panel, box } = kit(c);
    panel(0, 0, w, h, "#405873");
    box(9, 8, w - 18, h * 0.42, "#6de5de");
    for (let i = 0; i < 3; i++)
      box(12 + (i * w) / 4, h * 0.6, w * 0.17, 8, "#ffc456", 1, 1);
  },
};
export function renderPart(r, m, id) {
  const t = r.items.find((a) => a.id === id);
  const k = t
    ? {
        L1: "table",
        L2: "table",
        L3: "table",
        L4: "seat",
        L5: "plant",
        L6: "plant",
        F1: "bed",
        F2: "bed",
        F4: "rack",
      }[id] || "terminal"
    : id;
  const w = t ? t.w : r.w,
    h = t ? t.h : r.h;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (t) parts[k](c, w, h, id);
  else {
    c.clip(
      new Path2D(
        "M" + r.poly.map(([x, y]) => [x - r.x, y - r.y]).join("L") + "Z",
      ),
    );
    parts[k](c, r, m);
  }
  return [canvas, ...(t ? [t.p[0] - w / 2, t.p[1] - h / 2] : [r.x, r.y])];
}
export function pilot(c, m) {
  for (const r of rooms)
    for (const id of [
      "floor",
      "wall",
      ...r.items.map((t) => t.id).filter((id) => /^[LFT]/.test(id)),
    ]) {
      const key = r.code + "-" + id;
      if (!cache.has(key)) cache.set(key, renderPart(r, m, id));
      c.drawImage(...cache.get(key));
    }
}
