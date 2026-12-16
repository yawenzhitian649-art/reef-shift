// Stable world coordinates, indexed by map and task. Assets can be replaced separately.
export const devices = [
  [
    [688, 2460],
    [1752, 1588],
    [3276, 2444],
    [632, 1088],
    [3400, 1136],
    [3120, 976],
    [2048, 2920],
    [952, 1128],
  ],
  [
    [1745, 3224],
    [661, 2946],
    [3602, 3292],
    [3777, 1753],
    [2303, 1662],
    [4010, 2550],
    [2502, 3136],
    [1421, 680],
  ],
  [
    [733, 1512],
    [5157, 3561],
    [773, 2682],
    [6278, 2570],
    [7311, 1958],
    [6174, 1749],
    [3216, 1931],
    [3965, 3554],
  ],
];
export function inReach(map, p, id) {
  const xy = devices[map.id]?.[id];
  return (
    !!xy &&
    Math.hypot(p.x - xy[0], p.y - xy[1]) <=
      (map.id === 0 && id === 1 ? 205 : 145) &&
    map.roomAt(p.x, p.y) === map.roomAt(...xy) &&
    map.visible(p.x, p.y, ...xy)
  );
}
// x, y, vertical barrier. Each gate spans one 240-unit passage.
export const doors = [
  [
    [1208, 960, 1],
    [2944, 896, 1],
    [768, 1712, 0],
    [3376, 1728, 0],
  ],
  [
    [408, 961, 0],
    [2173, 527, 1],
    [680, 2406, 0],
    [2295, 2525, 0],
  ],
  [
    [387, 1949, 0],
    [2205, 1845, 1],
    [3924, 2943, 1],
    [4622, 3438, 1],
  ],
];
export const gateName = (i) => "扉 " + String.fromCharCode(65 + i);
export function crosses(gate, a, b) {
  if (!gate) return false;
  const [x, y, v] = gate;
  const from = v ? a.x - x : a.y - y,
    to = v ? b.x - x : b.y - y;
  if (from < 0 === to < 0) return false;
  const t = from / (from - to);
  return (
    Math.abs(v ? a.y + t * (b.y - a.y) - y : a.x + t * (b.x - a.x) - x) <= 122
  );
}
