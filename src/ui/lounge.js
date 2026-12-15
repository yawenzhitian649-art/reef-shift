import { outline, fixtures } from "../maps/lounge.js";
// Optional transparent PNG/WebP overrides in assets/maps/small/lounge/.
// Floor and wall share room bounds. Objects use their own world boxes.
export const files = {};
const bounds = [1176, 0, 1744, 1904];
const colors = ["#cabfb1", "#c5baac", "#cec3b5", "#c7bcaf"];
function floor(c) {
  c.save();
  const path = new Path2D("M" + outline.join("L") + "Z");
  c.clip(path);
  c.translate(2048, 1020);
  c.rotate(Math.PI / 4);
  for (let i = -14; i <= 14; i++)
    for (let j = -14; j <= 14; j++) {
      c.fillStyle =
        colors[
          (i + j) & 1
            ? 1 + 2 * ((i * j + i + 21) & 1)
            : (2 * ((i + j * 3 + 32) & 2)) / 2
        ];
      c.fillRect(i * 68, j * 68, 69, 69);
    }
  c.restore();
}
function walls(c) {
  c.lineJoin = "round";
  function stroke(p, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(p);
  }
  const shell = new Path2D("M" + outline.join("L") + "Z");
  const rim = new Path2D(
    "M1312 840 V676 L1460 528 H2636 L2784 676 V776 M2784 1016 V1500 L2636 1648 H2152 M1912 1648 H1460 L1312 1500 V1080",
  );
  c.save();
  let mask = new Path2D();
  mask.rect(...bounds);
  mask.addPath(shell);
  c.clip(mask, "evenodd");
  for (const [w, col] of [
    [178, "#080c17"],
    [166, "#344054"],
    [148, "#141928"],
    [138, "#778499"],
    [115, "#556176"],
    [48, "#343c50"],
    [24, "#171c2c"],
  ])
    stroke(rim, w, col);
  c.restore();
  c.save();
  c.clip(shell);
  stroke(rim, 30, "#342c3430");
  stroke(rim, 7, "#101424");
  c.restore();
  // Upper bulkhead, panel joints and recessed trim.
  const p = new Path2D(
    "M1312 667 V612 L1460 464 H2636 L2784 612 V667 L2636 519 H1460 Z",
  );
  c.fillStyle = "#657084";
  c.fill(p);
  stroke(p, 6, "#0a1020");
  stroke(new Path2D("M1314 646 L1460 499 H2636 L2782 646"), 15, "#883e50");
  for (let x = 1460; x <= 2636; x += 147)
    stroke(new Path2D("M" + x + " 466v52"), 3, "#222a3a");
}
function corridor(c) {
  for (const [x, y, w, h] of [
    [1176, 840, 136, 240],
    [2784, 776, 136, 240],
    [1912, 1648, 240, 256],
  ]) {
    c.save();
    c.translate(x, y);
    if (x === 1912) {
      c.translate(w, 0);
      c.rotate(Math.PI / 2);
    }
    const len = x === 1912 ? h : w;
    if (x === 1912) {
      c.fillStyle = "#1a2133";
      c.fillRect(0, -43, len, 326);
    }
    c.fillStyle = "#8395a5";
    c.fillRect(0, 0, len, 240);
    for (let y = 0; y <= 240; y += 48) {
      c.fillStyle = "#546779";
      c.fillRect(0, y, len, 3);
    }
    for (let u of [6, len - 15]) {
      c.fillStyle = "#415162";
      c.fillRect(u, 0, 9, 240);
      c.fillStyle = "#bac7d0";
      c.fillRect(u + 1, 0, 3, 240);
    }
    for (let y of [-23, 263]) {
      box(c, 0, y - 21, Math.min(len, 136), 42, 8, "#46546a");
      box(c, 18, y - 11, Math.min(len, 136) - 36, 22, 10, "#9ae7ff", "#1e3549");
      c.fillStyle = "#ecfcff";
      c.fillRect(25, y - 4, Math.min(len, 136) - 50, 8);
    }
    c.restore();
  }
}
function box(c, x, y, w, h, r, color, line = "#151725") {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = line;
  c.lineWidth = 5;
  c.stroke();
}
function seat(c) {
  box(c, -251, -142, 502, 192, 21, "#303346");
  for (let i = -2; i < 2; i++) {
    let x = i * 112;
    box(c, x, -131, 112, 95, 12, "#964457");
    box(c, x, -46, 112, 75, 10, "#b55869");
    c.fillStyle = "#d87980";
    c.fillRect(x + 9, -121, 94, 6);
    c.fillStyle = "#78364a";
    c.fillRect(x + 4, 8, 104, 16);
  }
  for (let x of [-258, 207]) {
    box(c, x, -86, 51, 138, 10, "#42495b");
    box(c, x, -86, 51, 87, 9, "#626c81");
  }
}
// Silhouettes in the 900-unit coordinate space of approved sheet 03.
const meeting =
  "M378 251 Q394 205 447 197 L452 207 Q467 205 483 208 L488 197 Q536 202 556 246 L556 251 L537 253 L537 262 L559 261 Q558 308 493 324 L485 306 Q469 310 450 306 L445 324 Q381 311 376 262 L398 262 L398 253Z";
const dining =
  "M199 163 Q209 131 259 121 L264 130 Q275 128 287 130 L292 121 Q332 129 346 159 L346 164 L330 166 L330 173 L349 172 Q347 216 295 229 L287 213 Q273 216 261 213 L255 229 Q196 217 196 173 L215 173 L215 166Z";
function piece(c, sheet, key, w, h) {
  if (key === "seat") return seat(c);
  const main = key === "meeting",
    plant = key.startsWith("plant");
  const [x, y, a, b, path] = plant
    ? [
        713,
        400,
        41,
        54,
        "M717 453V431L722 425L713 428Q713 410 726 412Q726 395 739 405Q756 398 752 412L743 423L752 433V453Z",
      ]
    : main
      ? [376, 197, 183, 127, meeting]
      : [196, 121, 153, 108, dining];
  c.translate(-w, plant ? h - 132 : -h);
  c.scale((2 * w) / a, (plant ? 132 : 2 * h) / b);
  c.translate(-x, -y);
  // Isolate the warm floor and its shadows, preserving light tray details.
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(a * 2);
  layer.height = Math.ceil(b * 2);
  const ctx = layer.getContext("2d", { willReadFrequently: true });
  ctx.scale(2, 2);
  ctx.translate(-x, -y);
  ctx.clip(new Path2D(path));
  ctx.drawImage(sheet, 0, 0, 900, (900 * sheet.height) / sheet.width);
  const image = ctx.getImageData(0, 0, layer.width, layer.height),
    rgba = image.data;
  for (let i = 0; i < rgba.length; i += 4) {
    const u = ((i / 4) % layer.width) / 2,
      v = Math.floor(i / 4 / layer.width) / 2;
    if (!plant && (u / a - 0.5) ** 2 + (v / b - 0.49) ** 2 < 0.094) continue;
    if (
      rgba[i] >= rgba[i + 2] - 4 &&
      rgba[i] > 52 &&
      rgba[i] >= rgba[i + 1] - 2
    )
      rgba[i + 3] = 0;
  }
  ctx.putImageData(image, 0, 0);
  c.drawImage(layer, x, y, a, b);
}
export function clearLounge() {
  room = null;
}
let room;
function bake(sheet, images) {
  const [x, y, w, h] = bounds,
    canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  c.translate(-x, -y);
  c.fillStyle = "#090e1a";
  c.fillRect(...bounds);
  for (const [key, paint] of Object.entries({ floor, walls, corridor })) {
    if (images[key]) c.drawImage(images[key], ...bounds);
    else paint(c);
  }
  for (let [key, a, b, u, v] of fixtures) {
    c.save();
    c.translate(a, b);
    c.shadowColor = "#19142355";
    c.shadowOffsetY = 9;
    c.shadowBlur = 5;
    c.fillStyle = "#46364250";
    c.beginPath();
    c.ellipse(0, 6, u, v, 0, 0, 7);
    c.fill();
    c.shadowColor = "transparent";
    const height = key === "seat" ? 194 : key.startsWith("plant") ? 132 : v * 2;
    if (images[key]) c.drawImage(images[key], -u, v - height, u * 2, height);
    else piece(c, sheet, key, u, v);
    c.restore();
  }
  return canvas;
}
export function lounge(c, sheet) {
  const [x, y, w, h] = bounds,
    t = c.getTransform();
  if (
    t.e + t.a * x > c.canvas.width ||
    t.f + t.d * y > c.canvas.height ||
    t.e + t.a * (x + w) < 0 ||
    t.f + t.d * (y + h) < 0
  ) {
    room = null;
    return;
  }
  if (!room) {
    const state = (room = { canvas: bake(sheet, {}) });
    if (Object.keys(files).length)
      Promise.all(
        Object.entries(files).map(async ([key, file]) => {
          const path = "assets/maps/small/lounge/" + file,
            i = new Image();
          i.src = window.art?.[path] || path;
          try {
            await i.decode();
            return [key, i];
          } catch {
            console.warn("素材読込失敗", path);
            return [key, null];
          }
        }),
      ).then((parts) => {
        if (room === state)
          state.canvas = bake(sheet, Object.fromEntries(parts));
      });
  }
  c.drawImage(room.canvas, x, y);
}
