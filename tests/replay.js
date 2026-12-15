import { maps } from "../src/maps/approved.js";
import { devices, doors } from "../src/maps/equipment.js";
import { scene, loaded, actor } from "../src/ui/art.js";
const make = (w, h) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return cv.getContext("2d");
};
const text = (c, str, x, y, n, col = "#fff") => {
  c.fillStyle = col;
  c.font = "bold " + n + "px sans-serif";
  c.fillText(str, x, y);
};
let full, m, clips;
window.prepareReplay = async ({ id, data }) => {
  await loaded;
  m = maps[id];
  clips = data;
  const w = 1800,
    h = Math.round((w * m.h) / m.w),
    z = (0.96 * w) / m.w;
  full = make(w, h);
  full.fillStyle = "#091827";
  full.fillRect(0, 0, w, h);
  full.save();
  scene(full, m, new Map(), { x: -1000, y: -1000, targets: [] }, w, h, true, 0);
  full.restore();
  const c = make(w, h + 146);
  c.fillStyle = "#0b1727";
  c.fillRect(0, 0, w, h + 146);
  c.drawImage(full.canvas, 0, 88);
  const mask = make(w, h),
    im = mask.createImageData(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = (i - w / 2) / z + m.w / 2,
        y = (j - h / 2) / z + m.h / 2;
      if (m.floor(x, y)) {
        const color = m.free(x, y) ? [18, 242, 165, 103] : [251, 82, 76, 115];
        im.data.set(color, (j * w + i) * 4);
      }
    }
  mask.putImageData(im, 0, 0);
  c.drawImage(mask.canvas, 0, 88);
  c.save();
  c.translate(w / 2, 88 + h / 2);
  c.scale(z, z);
  c.translate(-m.w / 2, -m.h / 2);
  for (const { label, f } of data) {
    c.beginPath();
    for (const [x, y] of f) c.lineTo(x, y);
    c.lineWidth = 2.4 / z;
    c.strokeStyle = label.startsWith("P") ? "#ffe398" : "#bd99ff";
    c.stroke();
  }
  for (const [i, [x, y]] of devices[id].entries()) {
    c.fillStyle = "#ffdb83";
    c.beginPath();
    c.arc(x, y, 14 / z, 0, 7);
    c.fill();
    text(c, "" + (i + 1), x - 6 / z, y + 7 / z, 19 / z, "#162331");
  }
  c.restore();
  text(
    c,
    "ORBIT   /   007-R      " +
      ["小型", "中型", "大型"][id] +
      "マップ   ・   歩行領域と通過試験",
    38,
    58,
    35,
  );
  text(c, data.length + " 区間   往復合格", 1450, 58, 29, "#64f8c6");
  for (const [i, [label, color]] of [
    ["歩行可能", "#5ff8c3"],
    ["家具・壁際の進入制限", "#ff8e7b"],
    ["実測経路", "#ffe398"],
    ["はしご・移動床", "#bd99ff"],
    ["番号はタスク設備", "#ffdb83"],
  ].entries())
    text(c, "●  " + label, [38, 330, 790, 1040, 1410][i], h + 124, 25, color);
  return c.canvas.toDataURL().split(",")[1];
};
const screen = make(960, 540);
window.frames7 = ({ index, back, offset, count, total }) => {
  const c = screen,
    track = clips[index],
    rows = back ? track.rev : track.f;
  let output = [];
  for (let i = offset; i < offset + count; i++) {
    const k = Math.round((i / (total - 1)) * (rows.length - 1)),
      [x, y, steps, face] = rows[k];
    c.fillStyle = "#091422";
    c.fillRect(0, 0, 960, 540);
    c.save();
    c.beginPath();
    c.rect(0, 68, 960, 425);
    c.clip();
    const z = (0.96 * full.canvas.width) / m.w,
      scale = Math.max(
        0.29,
        Math.min(
          0.53,
          430 / (Math.max(...rows.map((v) => Math.abs(v[0] - x))) + 240),
          192 / (Math.max(...rows.map((v) => Math.abs(v[1] - y))) + 180),
        ),
      );
    c.translate(480, 290);
    c.scale(scale, scale);
    c.translate(-x, -y);
    c.drawImage(
      full.canvas,
      m.w / 2 - full.canvas.width / 2 / z,
      m.h / 2 - full.canvas.height / 2 / z,
      full.canvas.width / z,
      full.canvas.height / z,
    );
    c.beginPath();
    for (const [a, b] of rows) c.lineTo(a, b);
    c.strokeStyle = "#ffdf78";
    c.lineWidth = 4 / scale;
    c.setLineDash([7 / scale, 8 / scale]);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    for (const [a, b] of rows.slice(0, k + 1)) c.lineTo(a, b);
    c.strokeStyle = "#44ffbe";
    c.stroke();
    c.save();
    c.translate(x, y);
    c.scale(0.65 / scale, 0.65 / scale);
    actor(c, { x: 0, y: 0, face, steps, moving: true, color: 0 }, "#ff625a");
    c.restore();
    c.restore();
    text(
      c,
      ["小型", "中型", "大型"][m.id] + "   /   " + track.label,
      26,
      44,
      26,
    );
    text(
      c,
      (back ? "復路" : "往路") + "   " + (index + 1) + " / " + clips.length,
      744,
      44,
      23,
      "#70ffcf",
    );
    text(
      c,
      "移動ログ再生     X " +
        Math.round(x) +
        "    Y " +
        Math.round(y) +
        "     STEP " +
        k +
        " / " +
        (rows.length - 1),
      26,
      524,
      18,
    );
    text(c, "区間ごとに再生速度を調整", 676, 524, 17, "#b0c7d7");
    c.fillStyle = "#65edc8";
    c.fillRect(0, 490, (960 * i) / (total - 1), 4);
    output.push(c.canvas.toDataURL("image/jpeg", 0.88).split(",")[1]);
  }
  return output;
};
