// Clockwise floor outline, world units. Door intervals belong to the existing paths.
export const outline = [
  [1460, 528],
  [2636, 528],
  [2784, 676],
  [2784, 1500],
  [2636, 1648],
  [1460, 1648],
  [1312, 1500],
  [1312, 676],
];
const edges = outline.map(([x, y], i) => {
  const [a, b] = outline[(i + 1) % outline.length],
    n = Math.hypot(a - x, b - y);
  return [x, y, (a - x) / n, (b - y) / n];
});
export const onFloor = (x, y, d = 0) =>
  edges.every(([a, b, u, v]) => u * (y - b) - v * (x - a) >= d);
export const fixtures = [
  ["meeting", 2048, 1152, 203, 148],
  ["west", 1690, 850, 190, 138],
  ["east", 2406, 850, 190, 138],
  ["seat", 2048, 580, 258, 52],
  ["plantL", 1494, 622, 48, 29],
  ["plantR", 2602, 622, 48, 29],
];
export function blocked(x, y, d = 0) {
  return fixtures.some(([key, a, b, w, h]) => {
    const u = Math.abs(a - x),
      v = Math.abs(b - y);
    if (key === "seat" || key.startsWith("plant"))
      return u <= w + d && v <= h + d;
    // Tucked-in seats project beyond the elliptical tabletop.
    if (
      v >= h * 0.56 - d &&
      v <= h * 0.94 + d &&
      Math.abs(u - w * 0.5) <= 0.2 * w + d
    )
      return true;
    return (u / (w + d)) ** 2 + (v / (h + d)) ** 2 <= 1;
  });
}
