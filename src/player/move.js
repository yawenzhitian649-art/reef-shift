export function spawn(map, name) {
  const [x, y] = map.spawn;
  return {
    x,
    y,
    name,
    role: "echo",
    active: true,
    ready: 0,
    face: 1,
    steps: 0,
  };
}
export function move(p, map, [dx, dy], dt, speed = 1) {
  const k =
    (230 * speed * Math.min(dt, 0.05)) / Math.max(1, Math.hypot(dx, dy));
  const r = 23;
  for (const [axis, d, max] of [
    ["x", dx, map.w],
    ["y", dy, map.h],
  ]) {
    const old = p[axis];
    p[axis] = Math.max(r, Math.min(max - r, old + d * k));
    if (
      map.free
        ? !map.free(p.x, p.y)
        : map.walls.some(
            ([x, y, w, h]) =>
              p.x > x - r && p.x < x + w + r && p.y > y - r && p.y < y + h + r,
          )
    )
      p[axis] = old;
    p.steps += Math.abs(p[axis] - old);
  }
  if (dx) p.face = Math.sign(dx);
}
