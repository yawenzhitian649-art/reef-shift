// Local deck insets where the temporary paintings end before the actual entry.
// Values address a subsection of an existing walk segment in proof-sheet space.
const insets = [
  [
    [1, 80, 142, 95, 142],
    [2, 207, 138, 188, 138],
    [3, 56, 194, 56, 202, 72, 202, 72, 220],
    [4, 219, 192, 219, 199, 201, 199, 187, 210, 187, 220],
    [8, 182, 220, 186, 220, 186, 235],
  ],
  [
    [1, 294, 172, 291, 155, 291, 141],
    [1, 313, 111, 329, 111],
    [6, 512, 133, 512, 143, 492, 143, 476, 166],
    [7, 471, 136, 471, 151, 460, 166],
    [8, 352, 175, 398, 175],
    [9, 398, 175, 447, 175],
    [10, 307, 222, 307, 234, 325, 234, 325, 248],
    [11, 348, 259, 353, 259, 353, 273],
    [12, 436, 261, 451, 261, 451, 276, 462, 276],
    [13, 402, 236, 402, 242, 413, 242, 413, 268],
    [16, 473, 220, 478, 220, 478, 232, 491, 232],
  ],
  [
    [3, 43, 206, 43, 231, 24, 242, 24, 267],
    [4, 123, 186, 138, 204, 151, 204],
    [6, 296, 163, 312, 163, 334, 145, 334, 184],
    [9, 309, 291, 309, 277, 347, 277, 347, 258],
    [18, 371, 78, 414, 78, 414, 89, 438, 89],
    [19, 516, 89, 527, 89, 552, 80, 555, 95],
    [26, 727, 163, 727, 176, 721, 176, 721, 197, 708, 197],
    [27, 727, 163, 757, 163, 757, 180, 765, 180, 765, 200, 779, 200],
    [29, 626, 176, 645, 176, 645, 200, 663, 200],
    [33, 644, 263, 629, 263, 629, 295, 588, 295],
    [34, 644, 263, 671, 263, 671, 289, 693, 289],
    [42, 550, 223, 550, 243, 588, 243, 588, 264],
  ],
];
export function thresholds(c, m) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  for (const [id, ...points] of insets[m.id]) {
    const width = m.widths[id - 1] * 2;
    // Clip the deck insert against the same zero-radius floor as visibility.
    c.save();
    const mask = new Path2D(),
      xs = points.filter((_, i) => !(i % 2)),
      ys = points.filter((_, i) => i % 2);
    const lo = Math.min(...xs) - width,
      hi = Math.max(...xs) + width,
      step = 0.5;
    for (
      let y = Math.min(...ys) - width;
      y < Math.max(...ys) + width;
      y += step
    ) {
      let begin = null;
      for (let x = lo; x <= hi; x += step) {
        const open =
          x < hi && m.free(...m.point(x + step / 2, y + step / 2), 0);
        if (open && begin === null) begin = x;
        if (!open && begin !== null) {
          mask.rect(begin, y, x - begin, step);
          begin = null;
        }
      }
    }
    c.clip(mask);
    const shape = new Path2D();
    for (let j = 0; j < points.length; j += 2)
      shape.lineTo(points[j], points[j + 1]);
    const paint = (w, color, dash = []) => {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.setLineDash(dash);
      c.stroke(shape);
    };
    paint(width, "#243242");
    paint(width - 1.3, "#778ca2");
    paint(width - 3, "#a4bacc");
    paint(width - 4, "#839cb2", [0.3, 6]);
    c.lineCap = "butt";
    paint(0.7, "#fff0a2", [2, 2]);
    c.restore();
  }
  c.restore();
}
