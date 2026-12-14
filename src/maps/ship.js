import { bay } from "./bay.js";
export const lobby = { ...bay, rooms: [[0, 0, bay.w, bay.h, "出発デッキ"]] };
const rooms = [
  [0, 0, 540, 600, "操縦室"],
  [540, 0, 720, 600, "カフェテリア"],
  [1260, 0, 540, 600, "通信室"],
  [0, 600, 540, 600, "電気室"],
  [540, 600, 720, 600, "保管庫"],
  [1260, 600, 540, 600, "医務室"],
];
const walls = [];
for (const [x, y, w, h] of rooms) {
  if (x)
    walls.push(
      [x - 10, y, 20, h / 2 - 84],
      [x - 10, y + h / 2 + 84, 20, h / 2 - 84],
    );
  if (y)
    walls.push(
      [x, y - 10, w / 2 - 84, 20],
      [x + w / 2 + 84, y - 10, w / 2 - 84, 20],
    );
  walls.push([x + 64, y + 76, 130, 84], [x + w - 194, y + h - 160, 130, 84]);
}
export const ship = { rooms, walls, w: 1800, h: 1200, spawn: [900, 300] };
export const world = (playing) => (playing ? ship : lobby);
