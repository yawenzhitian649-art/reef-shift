import assert from "node:assert/strict";
import { maps, nearby } from "../src/maps/approved.js";
import { fixtures } from "../src/maps/lounge.js";
const m = maps[0];
for (const [key, x, y, w, h] of fixtures) {
  assert(!m.free(x, y, 0), key);
  assert(!m.free(x, y + h + 19), key);
  assert(m.free(x, y + h + 21), key);
}
assert(m.free(2240, 1280));
assert(!m.visible(1790, 1152, 2300, 1152));
assert.equal(nearby(m, { x: 2048, y: 1362 }).label, "緊急会議");
for (const [x, y] of [
  [1312, 960],
  [2784, 896],
  [2032, 1648],
])
  assert(m.free(x, y));
for (const x of [1330, 2766]) {
  assert(!m.free(x, 1620, 0));
  assert(m.free(x, 1500, 0));
}
assert(!m.free(1400, 1570, 20));
assert(m.free(1400, 1550, 20));
console.log("Lounge OK");
