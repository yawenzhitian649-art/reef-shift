// [fixture ID, asset, centre x, centre y, width, height]. Shared by art and collision.
export const fixtures14 = [
  [],
  [
    ["F1", "bed", 385, 1010, 114, 192],
    ["F2", "bed", 854, 1010, 114, 192],
    ["F8", "samples", 627, 882, 108, 90],
    ["F9", "clinic-wall", 386, 841, 182, 45],
    ["F10", "clinic-wall", 854, 841, 182, 45],
  ],
  [
    ["F3", "console", 3388, 918, 320, 165],
    ["F11", "antenna", 3622, 1182, 167, 150],
    ["F12", "bench", 3588, 886, 138, 76],
  ],
  [
    ["F4", "panel", 470, 2120, 280, 173],
    ["F13", "gauges", 480, 2294, 245, 112],
    ["F14", "wiring", 1037, 2598, 152, 145],
    ["F15", "pipe", 367, 2670, 216, 118],
  ],
  [
    ["F5", "shelf", 1684, 2780, 258, 162],
    ["F6", "blue", 2368, 2810, 258, 166],
    ["F16", "drums", 2385, 3060, 202, 122],
    ["F17", "cases", 1842, 3030, 140, 96],
  ],
  [
    ["F7", "rotor", 3100, 2610, 428, 264],
    ["F18", "pipe", 3576, 2150, 226, 132],
    ["F19", "console", 3020, 2292, 198, 105],
    ["F20", "chill", 3562, 2544, 237, 153],
  ],
];
export const hitboxes = fixtures14
  .flat()
  .map(([, key, x, y, w, h]) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2]);
