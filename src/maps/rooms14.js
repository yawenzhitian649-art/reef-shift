import { rooms as old } from "./pilot.js";
import { fixtures14 } from "./deck14.js";
import { maps } from "./approved.js";
import { devices } from "./equipment.js";
const m = maps[0];
export const rooms = m.rooms.map(([, , , , name], i) => {
  const [x, y, a, b] = m.regions[i],
    w = a - x,
    h = b - y,
    k = Math.min(128, w * 0.12, h * 0.12);
  const poly = i
    ? [
        [x + k, y],
        [a - k, y],
        [a, y + k],
        [a, b - k],
        [a - k, b],
        [x + k, b],
        [x, b - k],
        [x, y + k],
      ]
    : old[0].poly;
  const items = i
    ? fixtures14[i].map(([id, key, X, Y, w, h]) => ({
        id,
        key,
        p: [X, Y],
        w,
        h,
      }))
    : old[0].items
        .filter((t) => t.id.startsWith("L"))
        .map((t) => (t.id === "L1" ? { ...t, w: 406, h: 296 } : t));
  devices[0].forEach((p, j) => {
    if (m.roomAt(...p) === name)
      items.push({
        id: "T" + (j + 1),
        key: [
          "wiring",
          "reader",
          "pipe",
          "filter",
          "console",
          "antenna",
          "reader",
          "samples",
        ][j],
        p,
        w: 96,
        h: 82,
      });
  });
  return { x, y, w, h, poly, name, items, code: "S0" + (i + 1) };
});
