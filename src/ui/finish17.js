// Decoration-only surface passes. Static details are baked into native-resolution tiles.
const paint = ["#58edd4", "#86d4ff", "#ffd079"];
export function lane(g, m, length, radius) {
  g.save();
  g.strokeStyle = paint[m.id] + "68";
  g.lineWidth = 3;
  g.setLineDash([32, 11, 8, 11]);
  for (const side of [-1, 1]) {
    const y = side * (radius - 22);
    g.beginPath();
    g.moveTo(15, y);
    g.lineTo(length - 15, y);
    g.stroke();
  }
  g.setLineDash([]);
  g.strokeStyle = "#e8f9ff65";
  g.lineWidth = 4;
  for (let x = 160; x < length - 70; x += 345) {
    for (let s = 0; s < 2; s++) {
      g.beginPath();
      g.moveTo(x + s * 13 - 7, -13);
      g.lineTo(x + s * 13 + 3, 0);
      g.lineTo(x + s * 13 - 7, 13);
      g.stroke();
    }
  }
  g.restore();
}
export function trim(g, m, r, i, col, art) {
  const { x, y, w, h } = r;
  g.save();
  // Insets and recessed service runs stop at a passage or bevel.
  for (let u = x + 95, n = 0; u < x + w - 205; u += 212, n++) {
    if ([0, 25, 50, 75, 100, 125, 150].some((d) => m.floor(u + d, y - 5)))
      continue;
    const k = (i + n * 3 + m.id) % 5;
    if (k === 0 || k === 2) {
      g.drawImage(k === 0 ? art.loom : art.info, u, y + 6, 142, 39);
    } else {
      g.fillStyle = "#142c40";
      g.fillRect(u, y + 14, 142, 17);
      g.fillStyle = col;
      g.fillRect(u + 7, y + 18, 128, 6);
      g.fillStyle = "#f3ffff";
      g.fillRect(u + 9, y + 18, 124, 2);
    }
  }
  const line = paint[m.id];
  for (const side of [-1, 1]) {
    const a = side < 0 ? x + 8 : x + w - 8;
    for (let v = y + 105; v < y + h - 162; v += 187) {
      if ([0, 25, 50, 75, 100].some((d) => m.floor(a + side * 15, v + d)))
        continue;
      g.save();
      g.translate(a, v);
      g.scale(-side, 1);
      g.fillStyle = "#102332";
      g.fillRect(0, 0, 15, 100);
      g.fillStyle = col;
      g.fillRect(4, 6, 6, 88);
      g.fillStyle = "#fff9";
      g.fillRect(4, 6, 2, 86);
      g.restore();
    }
  }
  // Legible deck stencil and flush inspection plates in genuinely clear floor areas.
  g.font = "900 23px monospace";
  g.fillStyle = "#0a1b32a0";
  g.fillRect(x + 60, y + h - 99, 156, 51);
  g.fillStyle = line;
  g.fillRect(x + 60, y + h - 99, 6, 51);
  g.fillText(
    ["ARC", "LAB", "AXL"][m.id] + "  " + String(i + 1).padStart(2, "0"),
    x + 78,
    y + h - 66,
  );
  for (let u = x + 206; u < x + w - 132; u += 430) {
    let v = y + h - 118;
    if (
      r.items.some(
        (q) =>
          Math.abs(q.p[0] - u) < q.w / 2 + 114 &&
          Math.abs(q.p[1] - v) < q.h / 2 + 94,
      ) ||
      m.floor(u, y + h + 5)
    )
      continue;
    g.strokeStyle = "#12243846";
    g.lineWidth = 3;
    g.strokeRect(u - 47, v - 25, 94, 50);
    g.fillStyle = "#10273937";
    for (let n = 0; n < 7; n++) g.fillRect(u - 34 + n * 10, v - 15, 4, 29);
  }
  g.restore();
}
export function mounting(g, key, w, h, col, id) {
  g.save();
  g.fillStyle = "#0314265c";
  g.beginPath();
  g.ellipse(1, h * 0.34, w * 0.46, h * 0.16, 0, 0, 7);
  g.fill();
  if (
    /^T/.test(id) ||
    [
      "jet",
      "engine",
      "rotor",
      "panel",
      "coils",
      "hoist",
      "chill",
      "oxygen",
      "arm",
      "helm",
      "cctv",
    ].includes(key)
  ) {
    const led = /^T/.test(id) ? "#ffde71" : col;
    g.lineWidth = 4;
    g.strokeStyle = led;
    g.beginPath();
    for (let x of [-1, 1])
      for (let y of [-1, 1]) {
        g.moveTo(x * (w / 2 + 6), y * (h / 2 - 12));
        g.lineTo(x * (w / 2 + 6), y * (h / 2 + 6));
        g.lineTo(x * (w / 2 - 14), y * (h / 2 + 6));
      }
    g.stroke();
  }
  g.restore();
}
export function cargoSeal(g, key, w, h, id) {
  if (!["blue", "drums", "cases", "shelf"].includes(key)) return;
  const j = Array.from(id).reduce((a, c) => a + c.charCodeAt(0), 0);
  g.save();
  g.translate(-w * 0.34, -h * 0.26);
  g.fillStyle = "#142335";
  g.fillRect(-4, -4, 56, 26);
  g.fillStyle = ["#f58648", "#ffdf81", "#7ce8dd", "#d7eeff"][j % 4];
  g.fillRect(0, 0, 48, 18);
  g.font = "bold 14px monospace";
  g.fillStyle = "#16233b";
  g.fillText("C-" + (j % 100), 3, 14);
  g.restore();
}
