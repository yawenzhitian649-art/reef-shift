import { doors } from "../maps/equipment.js";
const cell = 4;
function raster(m) {
  const stride = Math.ceil(m.w / cell),
    data = new Uint8Array(stride * Math.ceil(m.h / cell));
  for (const [i, [x, y, a, b]] of m.regions.entries()) {
    const l = Math.ceil(x / cell),
      r = Math.floor(a / cell);
    for (let j = Math.ceil(y / cell); j <= b / cell; j++) {
      for (let k = l; k <= r; k++)
        if (m.floor(k * cell, j * cell)) data[j * stride + k] = 1;
    }
  }
  return (x, y) =>
    x >= 0 &&
    x < m.w &&
    y >= 0 &&
    y < m.h &&
    data[Math.round(x / cell) + Math.round(y / cell) * stride];
}
const grids = new WeakMap();
const directions = Array.from({ length: 960 }, (_, i) => [
  Math.cos((i * Math.PI) / 480),
  Math.sin((i * Math.PI) / 480),
]);
let last;
export function shade(c, m, p) {
  if (p.ghost || p.lift) return;
  if (!grids.has(m)) grids.set(m, raster(m));
  const grid = grids.get(m),
    gate = doors[m.id][p.closed],
    open = gate
      ? (x, y) =>
          grid(x, y) &&
          !(
            Math.abs(x - gate[0]) < (gate[2] ? 8 : 120) &&
            Math.abs(y - gate[1]) < (gate[2] ? 120 : 8)
          )
      : grid,
    radius = p.vision || 810;
  if (!open(p.x, p.y)) return;
  if (
    last?.m !== m ||
    last.gate !== gate ||
    last.radius !== radius ||
    Math.hypot(last.x - p.x, last.y - p.y) > 1
  ) {
    const path = new Path2D();
    path.rect(-2000, -2000, m.w + 4000, m.h + 4000);
    for (const [i, [dx, dy]] of directions.entries()) {
      let d = 0;
      while (d < radius && open(p.x + d * dx, p.y + d * dy)) d += cell;
      // Include the near wall face; geometry beyond it is opaque.
      if (d < radius) {
        for (let step = cell / 2; step >= 0.5; step /= 2)
          if (!open(p.x + (d - step) * dx, p.y + (d - step) * dy)) d -= step;
        d += Math.min(34, d * 0.2 + 10);
      }
      d = Math.min(d, radius);
      const x = p.x + d * dx,
        y = p.y + d * dy;
      if (i) path.lineTo(x, y);
      else path.moveTo(x, y);
    }
    path.closePath();
    last = { m, gate, x: p.x, y: p.y, path, radius };
  }
  c.fillStyle = "#090e1a";
  c.fill(last.path, "evenodd");
  c.save();
  c.lineJoin = "round";
  c.strokeStyle = "#090e1a40";
  for (const width of [36, 24, 12, 6]) {
    c.lineWidth = width;
    c.stroke(last.path);
  }
  c.restore();
}
