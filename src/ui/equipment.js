import { upgraded, art } from "./deck14.js";
import { devices, doors, inReach, gateName } from "../maps/equipment.js";
import { jobs, available, faults, station } from "../tasks/catalog.js";
export function marks(c, m, p, z, overview) {
  const reserved = [];
  c.save();
  for (const i of p.targets || []) {
    const [x, y] = devices[m.id][i];
    if (!overview && !m.visible(p.x, p.y, x, y)) continue;
    const detailed = upgraded(m) && !overview,
      close = inReach(m, p, i),
      r = overview ? 13 / z : detailed ? 19 : 32;
    c.save();
    c.translate(x, y);
    if (detailed) c.translate(37, 26);
    else if (!overview) {
      c.fillStyle = "#606677";
      c.strokeStyle = "#17172a";
      c.lineWidth = 6;
      c.beginPath();
      c.roundRect(-52, -40, 104, 95, 12);
      c.fill();
      c.stroke();
      c.fillStyle = "#292d39";
      c.fillRect(-45, 37, 90, 11);
      c.fillStyle = close ? "#63f5a3" : "#ffbd4c";
      c.fillRect(-38, 40, 19, 5);
      for (let k = 0; k < 4; k++) c.fillRect(k * 8 + 9, 40, 4, 5);
    }
    if (overview && i === p.pin) {
      c.strokeStyle = "#101927";
      c.lineWidth = 9 / z;
      c.beginPath();
      c.arc(0, 0, 26 / z, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#ffdd54";
      c.lineWidth = 4 / z;
      c.stroke();
      c.fillStyle = "#ffdd54";
      c.beginPath();
      c.moveTo(0, -29 / z);
      c.lineTo(-9 / z, -42 / z);
      c.lineTo(9 / z, -42 / z);
      c.fill();
    }
    c.fillStyle = close ? "#55f3cc" : "#ffd467";
    c.strokeStyle = "#081728";
    c.lineWidth = r * 0.15;
    c.beginPath();
    c.roundRect(-r, -r, 2 * r, 2 * r, r * 0.35);
    c.fill();
    c.stroke();
    c.textAlign = "center";
    c.font = "bold " + r * 1.35 + "px sans-serif";
    c.fillStyle = "#082036";
    c.fillText(String(i + 1), 0, r * 0.48);
    if (!overview) {
      c.font = "bold 20px sans-serif";
      c.lineWidth = 5;
      c.fillStyle = "white";
      if (detailed) c.translate(-37, -38);
      let label = jobs[i][0] + (close ? " ・ 使用" : "");
      const w = c.measureText(label).width + 12;
      reserved.push({ x: x - w / 2, y: y - (detailed ? 83 : 71), w, h: 34 });
      c.save();
      c.fillStyle = "#061929d9";
      c.beginPath();
      c.roundRect(-w / 2 - 5, -70, w + 10, 33, 8);
      c.fill();
      c.fillStyle = close ? "#64ffce" : "#ffdc78";
      c.fillRect(-w / 2, -40, w, 3);
      c.restore();
      c.strokeText(label, 0, -46);
      c.fillText(label, 0, -46);
    }
    c.restore();
  }
  doors[m.id].forEach(([x, y, v], i) => {
    const closed = p.closed === i;
    c.save();
    c.translate(x, y);
    if (!overview) {
      c.save();
      c.fillStyle = closed ? "#ff7770" : "#5dffbd";
      for (let n = -1; n <= 1; n++)
        c.fillRect(n * 14 - 5, closed ? 0 : -34, 10, 4);
      c.restore();
    }
    if (!v) c.rotate(Math.PI / 2);
    c.fillStyle = closed ? "#ff624d" : "#4ee3bf";
    c.strokeStyle = "#06121e";
    c.lineWidth = 4;
    if (upgraded(m)) {
      const span = (
        m.id === 2
          ? [108, 180, 180, 126]
          : m.id
            ? [238, 238, 204, 204]
            : [192, 192, 224, 224]
      )[i];
      if (closed) {
        c.save();
        c.rotate(Math.PI / 2);
        c.drawImage(art.door, -span / 2, -45, span, 90);
        c.restore();
      }
      for (const dir of [-1, 1]) {
        c.drawImage(art["hall-wall"], -52, (dir * span) / 2 - 15, 104, 30);
        c.shadowColor = c.fillStyle = closed ? "#ff5344" : "#60ffdf";
        c.shadowBlur = 9;
        c.fillRect(-25, (dir * span) / 2 - 3, 50, 6);
        c.shadowBlur = 0;
      }
    } else
      for (const a of [-1, 1]) {
        const h = closed ? 120 : 23,
          top = a < 0 ? -120 : 120 - h;
        c.fillRect(-14, top, 28, h);
        c.strokeRect(-14, top, 28, h);
      }
    if (!v) c.rotate(-Math.PI / 2);
    c.font = "bold " + (overview ? 14 / z : 21) + "px sans-serif";
    c.textAlign = "center";
    c.lineWidth = overview ? 4 / z : 5;
    let label = gateName(i).slice(-1) + (closed ? " 閉" : " 開");
    const dy = upgraded(m) && !overview ? -146 : -24;
    if (!overview) reserved.push({ x: x - 44, y: y + dy - 25, w: 88, h: 34 });
    c.strokeText(label, 0, dy);
    c.fillText(label, 0, dy);
    c.restore();
  });
  c.restore();
  return reserved;
}
export function faultMap(box, m, s, choose, demo) {
  const board = document.createElement("div");
  board.className = "chart";
  box.append(board);
  const c = document.createElement("canvas");
  c.width = m.w / 4;
  c.height = m.h / 4;
  board.append(c);
  board.style.setProperty("--board", Math.round((54 * m.w) / m.h) + "vh");
  board.style.aspectRatio = m.w + "/" + m.h;
  const ctx = c.getContext("2d");
  ctx.scale(0.25, 0.25);
  ctx.strokeStyle = "#365b77";
  ctx.lineWidth = 185;
  ctx.lineJoin = "round";
  for (const path of m.paths) {
    ctx.beginPath();
    for (let i = 0; i < path.length; i += 2)
      ctx.lineTo(...m.point(path[i], path[i + 1]));
    ctx.stroke();
  }
  m.rooms.forEach((r, i) => {
    const [x, y, a, b] = m.regions[i];
    ctx.fillStyle = "#1d4059";
    ctx.strokeStyle = "#6596af";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(x, y, a - x, b - y, 45);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold " + m.w / 55 + "px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#b5d4df";
    ctx.fillText(r[4], (a + x) / 2, y + m.w / 42, a - x);
  });
  const caption = document.createElement("strong");
  caption.textContent = "対象をタップして選択";
  const go = document.createElement("button");
  go.textContent = demo ? "復旧を試す" : "発動";
  go.disabled = true;
  box.append(caption, go);
  function pin(id, x, y, door) {
    const b = document.createElement("button");
    board.append(b);
    const label = id === 4 ? gateName(door) : faults[id][0];
    b.textContent = label;
    b.dataset.fault = id;
    if (id === 4) b.dataset.door = door;
    b.style.left = (x / m.w) * 100 + "%";
    b.style.top = (y / m.h) * 100 + "%";
    b.disabled = !demo && (!s.options["enable" + id] || s.cd > 0 || s.out);
    b.onclick = () => {
      board.querySelector(".picked")?.classList.remove("picked");
      b.classList.add("picked");
      caption.textContent =
        label +
        "　" +
        (s.options["time" + id] + (faults[id][2] && !demo ? s.grace : 0)) +
        "秒";
      go.disabled = false;
      go.onclick = () => choose(id, door);
    };
  }
  for (let id of available[m.id])
    if (id !== 4) {
      const [x, y, a, b] =
        m.regions[
          m.rooms.findIndex((r) => r[4] === station(faults[id][1], m.id))
        ];
      pin(id, (x + a) / 2, y + (b - y) * 0.62);
    }
  doors[m.id].forEach(([x, y], i) => pin(4, x, y, i));
}
