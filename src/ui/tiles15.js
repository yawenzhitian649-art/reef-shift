// Bounded native resolution tiles. Two-pixel gutters retain filtering at fractional zoom.
const side = 512,
  pad = 2,
  limit = 20,
  pool = new Map();
let active, preview;
export function release() {
  generation++;
  for (const t of pool.values()) t.width = 0;
  pool.clear();
  if (preview) preview.width = 0;
  preview = active = null;
}
export function stats() {
  const bytes = (t) => 4 * t.width * t.height;
  return {
    map: active?.id,
    count: pool.size,
    bytes: [...pool.values()].reduce(
      (n, t) => n + bytes(t),
      preview ? bytes(preview) : 0,
    ),
  };
}
export function tiles(c, m, x, y, w, h, overview, paint) {
  if (active !== m) {
    release();
    active = m;
  }
  const draw = (g, l, t, r, b) =>
    paint(g, m, (u, v, a, d) => u <= r && a >= l && v <= b && d >= t);
  if (overview) {
    if (c.canvas.width >= m.w * 0.95 && c.canvas.height >= m.h * 0.95) {
      draw(c, 0, 0, m.w, m.h);
      return;
    }
    if (!preview) {
      preview = document.createElement("canvas");
      preview.width = 1400;
      preview.height = Math.ceil((m.h * 1400) / m.w);
      const g = preview.getContext("2d");
      g.scale(1400 / m.w, preview.height / m.h);
      draw(g, 0, 0, m.w, m.h);
    }
    c.drawImage(preview, 0, 0, m.w, m.h);
    return;
  }
  const get = (i, j) => {
    const key = i + ":" + j;
    let a = pool.get(key);
    if (a) pool.delete(key);
    else {
      if (pool.size >= limit) {
        const k = pool.keys().next().value;
        a = pool.get(k);
        pool.delete(k);
      } else {
        a = document.createElement("canvas");
        a.width = a.height = side + pad * 2;
      }
      const g = a.getContext("2d"),
        l = i * side - pad,
        t = j * side - pad;
      g.save();
      g.translate(-l, -t);
      draw(g, l, t, l + a.width, t + a.height);
      g.restore();
    }
    pool.set(key, a);
    return a;
  };
  if (!c) {
    get(Math.floor(x / side), Math.floor(y / side));
    return;
  }
  const low = (n, d) => Math.max(0, Math.floor((n - d / 2) / side)),
    high = (n, d, cap) => Math.ceil(Math.min(cap, n + d / 2) / side);
  const L = low(x, w),
    R = high(x, w, m.w),
    T = low(y, h),
    B = high(y, h, m.h);
  for (let i = L; i < R; i++)
    for (let j = T; j < B; j++)
      c.drawImage(
        get(i, j),
        pad,
        pad,
        side,
        side,
        i * side,
        j * side,
        side,
        side,
      );
  // A single neighbouring tile per idle slot. Discard obsolete work on map changes.
  if ((R - L) * (B - T) < limit && !scheduled) {
    const sx = x - w / 2 - L * side,
      sy = y - h / 2 - T * side;
    const requests = [];
    if (sx < 85 && L > 0) for (let j = T; j < B; j++) requests.push([L - 1, j]);
    if (R * side - x - w / 2 < 85 && R * side < m.w)
      for (let j = T; j < B; j++) requests.push([R, j]);
    if (sy < 85 && T > 0) for (let i = L; i < R; i++) requests.push([i, T - 1]);
    if (B * side - y - h / 2 < 85 && B * side < m.h)
      for (let i = L; i < R; i++) requests.push([i, B]);
    const spare = limit - (R - L) * (B - T);
    const next = requests
      .slice(0, spare)
      .find(([i, j]) => !pool.has(i + ":" + j));
    if (next) {
      scheduled = true;
      const owner = generation;
      idle(() => {
        scheduled = false;
        if (owner === generation && active === m) get(...next);
      });
    }
  }
}
let scheduled = false,
  generation = 0;
export function idle(fn) {
  if (globalThis.requestIdleCallback) requestIdleCallback(fn, { timeout: 120 });
  else requestAnimationFrame(() => setTimeout(fn, 0));
}
