import { onFloor, blocked } from "./lounge.js";
import { plans } from "./plans.js";
export const maps = plans.map((m, id) => {
  const [ox, oy, w, h] = m.crop,
    k = m.k;
  const point = (x, y) => [(x - ox) * k, (y - oy) * k];
  const rect = ([x, y, a, b]) => [...point(x, y), ...point(a, b)];
  const regions = m.rooms.map(rect),
    walls = m.blocks.map(rect);
  for (let line of m.paths)
    for (let i = 2; i < line.length; i += 2) {
      const [x, y] = point(line[i - 2], line[i - 1]),
        [a, b] = point(line[i], line[i + 1]);
      let steps = Math.ceil(Math.hypot(a - x, b - y) / 50) || 1;
      for (let j = 0; j <= steps; j++) {
        let u = x + ((a - x) * j) / steps,
          v = y + ((b - y) * j) / steps;
        if (a === x || b === y) {
          regions.push([
            Math.min(x, a) - 120,
            Math.min(y, b) - 120,
            Math.max(x, a) + 120,
            Math.max(y, b) + 120,
          ]);
          break;
        }
        regions.push([u - 120, v - 120, u + 120, v + 120]);
      }
    }
  function inside(r, x, y, d = 0) {
    return x >= r[0] - d && x <= r[2] + d && y >= r[1] - d && y <= r[3] + d;
  }
  const free = (x, y, d = 20) =>
    regions.some((r, i) =>
      id === 0 && i === 0 ? onFloor(x, y, d) : inside(r, x, y, -d),
    ) &&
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
  const vents = m.vents.map((q) => closest(...point(...q)));
  const roomAt = (x, y) =>
    m.rooms[
      regions.findIndex((r, i) =>
        id === 0 && i === 0 ? onFloor(x, y) : inside(r, x, y),
      )
    ]?.[4] || "通路";
  return {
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
