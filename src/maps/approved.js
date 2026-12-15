import { onFloor, blocked } from "./lounge.js";
import { plans } from "./plans.js";
export const maps = plans.map((m, id) => {
  const [ox, oy, w, h] = m.crop,
    k = m.k;
  const point = (x, y) => [(x - ox) * k, (y - oy) * k];
  const rect = ([x, y, a, b]) => [...point(x, y), ...point(a, b)];
  const regions = m.rooms.map(rect),
    walls = m.blocks.map(rect);
  // Treat diagonal segments as capsules, not broad rectangles.
  const segments = [];
  for (const [index, line] of m.paths.entries()) {
    const radius = m.widths[index] * k;
    for (let j = 2; j < line.length; j += 2) {
      const [x, y] = point(line[j - 2], line[j - 1]),
        [a, b] = point(line[j], line[j + 1]);
      const dx = a - x,
        dy = b - y,
        len = dx * dx + dy * dy || 1;
      const bounds = [
        Math.min(x, a) - radius,
        Math.min(y, b) - radius,
        Math.max(x, a) + radius,
        Math.max(y, b) + radius,
      ];
      regions.push(bounds);
      segments.push({ bounds, x, y, dx, dy, len, radius });
    }
  }
  function inside(r, x, y, d = 0) {
    return x >= r[0] - d && x <= r[2] + d && y >= r[1] - d && y <= r[3] + d;
  }
  function room(i, x, y, d = 0) {
    if (id === 0 && i === 0) return onFloor(x, y, d);
    const r = regions[i];
    if (!inside(r, x, y, -d)) return false;
    const bevel = Math.min(8 * k, (r[2] - r[0]) * 0.12, (r[3] - r[1]) * 0.12);
    return (
      Math.min(x - r[0], r[2] - x) + Math.min(y - r[1], r[3] - y) >=
      bevel + 1.414 * d
    );
  }
  function floor(x, y, d = 0) {
    for (let i = 0; i < m.rooms.length; i++) if (room(i, x, y, d)) return true;
    for (const s of segments) {
      if (!inside(s.bounds, x, y, -d) || s.radius < d) continue;
      const a = x - s.x,
        b = y - s.y,
        t = Math.max(0, Math.min(1, (a * s.dx + b * s.dy) / s.len));
      if ((a - t * s.dx) ** 2 + (b - t * s.dy) ** 2 <= (s.radius - d) ** 2)
        return true;
    }
    return false;
  }
  const free = (x, y, d = 20) =>
    floor(x, y, d) &&
    (id !== 0 || !blocked(x, y, d)) &&
    !walls.some((r) => inside(r, x, y, d));
  function visible(x, y, a, b) {
    let n = Math.ceil(Math.hypot(x - a, y - b) / 16);
    for (let i = 1; i < n; i++)
      if (!free(x + ((a - x) * i) / n, y + ((b - y) * i) / n, 0)) return false;
    return true;
  }
  function closest(x, y, used = []) {
    for (let r = 0; r < 850; r += 18)
      for (let t = 0; t < 6.28; t += 0.24) {
        let a = x + r * Math.cos(t),
          b = y + r * Math.sin(t);
        if (
          free(a, b) &&
          used.every((q) => Math.hypot(a - q[0], b - q[1]) >= 82)
        )
          return [a, b];
      }
    throw Error("no spawn");
  }
  const spawn = point(...m.start),
    spots = [];
  for (let i = 0; i < 15; i++) spots.push(closest(...spawn, spots));
  const locations = m.rooms
    .slice(0, [6, 9, 15][id])
    .map((r) => closest(...point(r[5], r[6])));
  const links = (m.links || []).map(([x, y, a, b]) => [
    closest(...point(x, y)),
    closest(...point(a, b)),
  ]);
  const vents = m.vents.map((q, i) =>
    closest(...point(...(id === 0 && i === 1 ? [203, 153] : q))),
  );
  const roomAt = (x, y) => m.rooms.find((_, i) => room(i, x, y))?.[4] || "通路";
  return {
    floor,
    ...m,
    markerPositions: m.vents,
    id,
    roomAt,
    regions,
    point,
    free,
    visible,
    locations,
    spots,
    spawn,
    w: w * k,
    h: h * k,
    links,
    vents,
    meeting: point(...m.meeting),
  };
});
export function nearby(m, p) {
  for (const [i, pair] of m.links.entries())
    for (let j = 0; j < 2; j++) {
      if (Math.hypot(p.x - pair[j][0], p.y - pair[j][1]) < 145)
        return {
          dest: pair[1 - j],
          label: i === 3 ? "移動床" : "はしご",
          duration: i === 3 ? 2200 : 1000,
        };
    }
  if (Math.hypot(p.x - m.meeting[0], p.y - m.meeting[1]) < 240)
    return { label: "緊急会議" };
  if (
    m.vents.some(
      ([x, y]) =>
        Math.hypot(p.x - x, p.y - y) < 115 && m.visible(p.x, p.y, x, y),
    )
  )
    return { label: "ベント" };
  return { label: m.roomAt(p.x, p.y) };
}
