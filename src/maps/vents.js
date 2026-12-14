// Each ring is an isolated network of index references into the approved vent positions.
export const networks = [
  [
    [0, 1],
    [2, 3, 4],
  ],
  [
    [0, 1, 2],
    [3, 4],
  ],
  [
    [0, 1, 2],
    [3, 4, 5],
    [6, 10, 11],
    [7, 8, 9],
  ],
];
export function destination(mapId, index, dir) {
  const ring = networks[mapId]?.find((nodes) => nodes.includes(index));
  if (!ring || ![1, -1].includes(dir)) return index;
  return ring[(ring.indexOf(index) + dir + ring.length) % ring.length];
}
