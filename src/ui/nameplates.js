// Labels only see players already approved by the visibility pass.
const stamps = new Map();
function stamp(name, size, self) {
  const key = JSON.stringify([name, size, self]);
  if (stamps.has(key)) return stamps.get(key);
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d"),
    font = "bold " + size + "px system-ui";
  g.font = font;
  const w = Math.ceil(Math.min(8 * size, g.measureText(name).width)) + 14,
    h = size + 12;
  canvas.width = w * 2;
  canvas.height = h * 2;
  g.scale(2, 2);
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.strokeStyle = "#07101c";
  g.fillStyle = self ? "#ffea8c" : "#fff";
  g.strokeText(name, w / 2, h / 2, w - 12);
  g.fillText(name, w / 2, h / 2, w - 12);
  if (stamps.size >= 64) stamps.delete(stamps.keys().next().value);
  const item = { canvas, w, h };
  stamps.set(key, item);
  return item;
}
export function nameplates(c, players, self, size, dy, reserved = []) {
  if (!players.length) return [];
  const tr = c.getTransform(),
    left = (5 - tr.e) / tr.a,
    right = left + (c.canvas.width - 10) / tr.a,
    top = (5 - tr.f) / tr.d,
    bottom = top + (c.canvas.height - 10) / tr.d;
  const placed = reserved.filter(
    (b) => b.x + b.w > left && b.y + b.h > top && b.x < right && b.y < bottom,
  );
  const first = placed.length;
  for (const p of [...players].sort(
    (a, b) =>
      (b === self) - (a === self) || (a.id ?? a.color) - (b.id ?? b.color),
  )) {
    if (
      !p.name ||
      p.x < left - 35 ||
      p.x > right + 35 ||
      p.y < top ||
      p.y > bottom + 90
    )
      continue;
    const { canvas, w, h } = stamp(p.name, size, p === self),
      origin = p.y - dy - h / 2;
    const x0 = Math.max(left, Math.min(right - w, p.x - w / 2));
    let best = Infinity,
      bx = x0,
      by = origin;
    // At a given height, every nearest free slot touches an earlier label or the anchor.
    for (let j = 0; j <= players.length + 3; j++) {
      const delta = (j % 2 ? -1 : 1) * Math.ceil(j / 2) * (h + 3);
      if (Math.abs(delta) > best) break;
      const y = Math.max(top, Math.min(bottom - h, origin + delta)),
        blocks = placed.filter((b) => y < b.y + b.h + 2 && y + h + 2 > b.y);
      const slots = [x0];
      for (const b of blocks) slots.push(b.x - w - 4, b.x + b.w + 4);
      for (const x of slots) {
        if (
          x < left ||
          x + w > right ||
          blocks.some((b) => x < b.x + b.w + 2 && x + w + 2 > b.x)
        )
          continue;
        let cost = Math.abs(x - x0) * 1.15 + Math.abs(y - origin);
        if (
          players.some(
            (q) =>
              x < q.x + 32 &&
              x + w > q.x - 32 &&
              y < q.y + 2 &&
              y + h > q.y - 88,
          )
        )
          cost += 190;
        if (cost < best) {
          best = cost;
          bx = x;
          by = y;
        }
      }
    }
    if (!Number.isFinite(best)) {
      for (let y = top; y + h < bottom; y += h + 3) {
        let x = left;
        for (const b of placed
          .filter((b) => y < b.y + b.h + 2 && y + h + 2 > b.y)
          .sort((a, b) => a.x - b.x)) {
          if (x + w + 2 <= b.x) break;
          x = Math.max(x, b.x + b.w + 3);
        }
        if (x + w <= right) {
          bx = x;
          by = y;
          break;
        }
      }
    }
    placed.push({ x: bx, y: by, w, h, canvas, p });
  }
  placed.splice(0, first);
  c.save();
  for (const { p, x, y, w, h } of placed)
    if (Math.hypot(x + w / 2 - p.x, y + h / 2 - p.y + dy) > 25) {
      c.strokeStyle = p.tint || "#bde7ff";
      c.lineWidth = 2;
      c.globalAlpha = 0.7;
      c.beginPath();
      c.moveTo(p.x, p.y - 84);
      c.lineTo(x + w / 2, y + h / 2);
      c.stroke();
    }
  c.globalAlpha = 1;
  for (const b of placed) c.drawImage(b.canvas, b.x, b.y, b.w, b.h);
  c.restore();
  return placed;
}
