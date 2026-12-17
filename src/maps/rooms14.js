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
import { medium } from "./medium15.js";
import { flagship } from "./flagship.js";
export const cabins = buildDeck(maps[1], medium);
export const decks = buildDeck(maps[2], flagship);
function buildDeck(mid, layout) {
  return mid.rooms.map(([, , , , name], i) => {
    const [x, y, a, b] = mid.regions[i],
      w = a - x,
      h = b - y,
      k = Math.min(8 * mid.k, w * 0.12, h * 0.12);
    const items = layout[i].map(([key, u, v, w, h], j) => ({
      key,
      id: (mid.id === 2 ? "L" : "M") + i + "-" + j,
      p: [u, v],
      w,
      h,
    }));
    devices[mid.id].forEach((p, j) => {
      if (mid.roomAt(...p) === name)
        items.push({
          id: "T" + (j + 1),
          key: [
            "wiring",
            "reader",
            "pipe",
            "work",
            "info",
            "antenna",
            "reader",
            "samples",
          ][j],
          p,
          w: 96,
          h: 82,
        });
    });
    return {
      name,
      x,
      y,
      w,
      h,
      items,
      poly: [
        [x + k, y],
        [a - k, y],
        [a, y + k],
        [a, b - k],
        [a - k, b],
        [x + k, b],
        [x, b - k],
        [x, y + k],
      ],
    };
  });
}
