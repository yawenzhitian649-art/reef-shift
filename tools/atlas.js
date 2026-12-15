import { maps } from "../src/maps/approved.js";
import { fixtures, outline } from "../src/maps/lounge.js";
import { devices, doors } from "../src/maps/equipment.js";
import { routes } from "../src/maps/routes.js";
import { jobs, station, faults, available } from "../src/tasks/catalog.js";
import { networks } from "../src/maps/vents.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const names = [
  "医療ベッド 医療ベッド 通信卓・アンテナ 配電盤 木箱 コンテナ 主機",
  "ソファ 食卓 招集卓 分析槽 医療ベッド 医療ベッド 作業クレーン 管理卓 配電盤 木箱 コンテナ 主機 通信卓",
  "配電盤 作業台 主機 棚 ソファ 食卓 寝台 寝台 寝台 会議卓 荷箱 棚 荷箱 搬送車 ドラム缶 監視卓 通信ラック・アンテナ 操舵卓 操縦席 医療ベッド 医療ベッド 酸素槽 栽培棚 分析卓・培養槽 管理卓",
].map((s) => s.split(" "));
const shared = new Set(
  "医療ベッド 木箱 コンテナ 棚 ソファ 食卓 寝台 荷箱 ドラム缶 植栽 ベンチ".split(
    " ",
  ),
);
const round = (n) => +n.toFixed(2),
  pair = (p) => p.map(round).join(", "),
  path = (a) => a.map(pair).join(" → "),
  size = (w, h) => Math.ceil(w) + " × " + Math.ceil(h);
const dist = ([x, y], [[a, b], [u, v]]) => {
  let dx = u - a,
    dy = v - b,
    t = Math.min(
      1,
      Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
    );
  return Math.hypot(x - a - dx * t, y - b - dy * t);
};
const out = "../review10/",
  data = [];
for (const m of maps) {
  const i = m.id,
    k = m.k,
    map = ["小型", "中型", "大型"][i];
  const rooms = m.rooms.map((r, j) => {
    const [x, y, a, b] = m.regions[j],
      w = a - x,
      h = b - y,
      d = Math.min(8 * k, 0.12 * w, 0.12 * h);
    const poly =
      !i && !j
        ? outline
        : [
            [x + d, y],
            [a - d, y],
            [a, y + d],
            [a, b - d],
            [a - d, b],
            [x + d, b],
            [x, b - d],
            [x, y + d],
          ];
    return {
      map,
      name: r[4],
      code:
        "SML"[i] +
        (j < m.locations.length ? String(j + 1).padStart(2, "0") : "X"),
      x,
      y,
      w,
      h,
      poly,
      items: [],
      connections: [],
      doors: [],
      repairs: available[i]
        .filter((n) => n !== 4 && station(faults[n][1], i) === r[4])
        .map((n) => faults[n][0]),
    };
  });
  const at = (p) => rooms.find((r) => r.name === m.roomAt(...p));
  const paths = routes[i].map(([name, r, ...line], j) => {
    const pts = [];
    for (let n = 0; n < line.length; n += 2)
      pts.push(m.point(line[n], line[n + 1]));
    const edges = pts.slice(1).map((p, n) => [pts[n], p]);
    const code = "P" + String(j + 1).padStart(2, "0"),
      width = 2 * r * k;
    for (const room of rooms) {
      const hits = [];
      for (let e = 0; e < room.poly.length; e++) {
        const [x, y] = room.poly[e],
          [a, b] = room.poly[(e + 1) % room.poly.length];
        const n = Math.ceil(Math.hypot(x - a, y - b));
        let first, last;
        for (let t = 0; t <= n; t++) {
          const p = [x + ((a - x) * t) / n, y + ((b - y) * t) / n];
          if (
            edges.some((edge) => dist(p, edge) <= width / 2) &&
            m.free(...p, 0)
          ) {
            first ??= p;
            last = p;
          } else if (first) {
            hits.push([first, last]);
            first = null;
          }
        }
        if (first) hits.push([first, last]);
      }
      if (hits.length || pts.some((p) => at(p) === room))
        room.connections.push({ code, name, width, hits, pts });
    }
    return { code, name, width, pts, edges };
  });
  const nearby = (p) =>
    paths
      .map((q) => [q, Math.min(...q.edges.map((e) => dist(p, e)))])
      .sort((a, b) => a[1] - b[1])[0][0];
  const outside = [];
  function item(id, name, p, w, h, hit, usage, room = at(p)) {
    const asset = {
      id,
      name,
      p,
      w,
      h,
      hit,
      usage,
      owner: room?.name || "通路 " + nearby(p).code,
    };
    (room?.items || outside).push(asset);
  }
  assert.equal(names[i].length, m.blocks.length);
  m.blocks.forEach(([l, t, r, b], j) => {
    const name = names[i][j],
      p = m.point((l + r) / 2, (t + b) / 2);
    item(
      "F" + (j + 1),
      name,
      p,
      (r - l) * k,
      (b - t) * k,
      "矩形・進入不可",
      shared.has(name) ? "共通候補" : "専用",
    );
  });
  if (!i)
    fixtures.forEach(([key, x, y, w, h], j) =>
      item(
        "L" + (j + 1),
        ["招集卓", "食卓", "食卓", "ベンチ", "植栽", "植栽"][j],
        [x, y],
        w * 2,
        h * 2,
        (j < 3 ? "楕円" : "矩形") + "・進入不可",
        j ? "共通候補" : "専用",
      ),
    );
  devices[i].forEach((p, j) =>
    item(
      "T" + (j + 1),
      jobs[j][0],
      p,
      104,
      95,
      "同室・視線・距離≦" + (!i && j === 1 ? 205 : 145),
      "共通端末＋作業別表示",
    ),
  );
  m.vents.forEach((p, j) =>
    item(
      "V" + (j + 1),
      "ベント 系統" + (networks[i].findIndex((r) => r.includes(j)) + 1),
      p,
      68,
      40,
      "視線・距離＜115",
      "共通",
    ),
  );
  item("E", "招集操作点", m.meeting, 0, 0, "距離＜240", "卓に統合");
  m.links.forEach((ab, j) =>
    ab.forEach((p, n) =>
      item(
        "X" + (j + 1) + "AB"[n],
        (j === 3 ? "移動床" : "はしご") + " → " + pair(ab[1 - n]),
        p,
        j === 3 ? 630 : 0,
        j === 3 ? 315 : 0,
        "距離＜145",
        j === 3 ? "専用・床本体" : "共通・背景一体",
      ),
    ),
  );
  const gates = doors[i].map(([x, y, v], j) => {
    const p = [x, y],
      q = nearby(p),
      id = "ABCD"[j];
    const g = {
      id,
      p,
      axis: v ? "縦" : "横",
      code: q.code,
      dims: v ? "28 × 240" : "240 × 28",
    };
    for (const room of rooms)
      if (room.connections.some((r) => r.code === q.code) || at(p) === room)
        room.doors.push(g);
    return g;
  });
  data.push({
    map,
    w: m.w,
    h: m.h,
    crop: m.crop,
    k,
    rooms,
    paths,
    gates,
    outside,
  });
}
const rooms = data.flatMap((m) => m.rooms);
assert.equal(rooms.filter((r) => !r.code.endsWith("X")).length, 30);
const all = data.flatMap((m) => [
  ...m.rooms.flatMap((r) => r.items),
  ...m.outside,
]);
for (const [letter, n] of Object.entries({
  F: 45,
  L: 6,
  T: 24,
  V: 22,
  E: 3,
  X: 8,
}))
  assert.equal(all.filter((a) => a.id.startsWith(letter)).length, n);
fs.writeFileSync(out + "assets.json", JSON.stringify(data, null, 2));
const table = (head, rows) =>
  "<div class=scroll><table><tr>" +
  head
    .split("|")
    .map((t) => "<th>" + t + "</th>")
    .join("") +
  "</tr>" +
  rows
    .map(
      (row) => "<tr>" + row.map((t) => "<td>" + t + "</td>").join("") + "</tr>",
    )
    .join("") +
  "</table></div>";
const items = (rows) =>
  rows.length
    ? table(
        "ID|家具・設備|中心／操作点 X, Y|幅 × 高さ|推奨原画 px|当たり判定・操作|素材区分",
        rows.map((a) => [
          a.id,
          a.name,
          pair(a.p),
          a.w ? size(a.w, a.h) : "点",
          a.w
            ? size(2 * a.w, 2 * a.h)
            : a.id.startsWith("X")
              ? "290 × 290 案"
              : "卓と共用",
          a.hit,
          a.usage,
        ]),
      )
    : "独立設備なし";
const gate = (g) =>
  g.id + "　" + g.axis + " " + g.dims + "　中心 " + pair(g.p) + "　" + g.code;
let html = `<!doctype html><html lang=ja><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>ORBIT SHIFT 010　素材台帳</title>
<style>body{margin:auto;max-width:1180px;padding:3%;background:#111b2b;color:#eaf3fa;font:16px/1.7 system-ui}h2,h3,summary,a,small{color:#79ebcf}h2{border-top:2px solid #537084;padding-top:20px}a{display:inline-block;margin:4px;padding:4px 9px;background:#24364d;border-radius:6px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:8px;border:1px solid #42546a;text-align:left;min-width:64px}th{background:#27384e}summary{cursor:pointer;padding:12px}svg{display:block;width:100%;max-height:440px;background:#0c1421}.scroll{overflow:auto}article{break-inside:avoid;border-top:1px solid #486078;margin:30px 0}b{color:#ffd077}@media print{body{color:black;background:white}th{background:#ddd}.scroll{overflow:visible}td,th{font-size:10px}}</style>
<small>ORBIT SHIFT　/　010　ART INVENTORY</small><h1>高解像度化の素材台帳</h1>
<p>承認済みの小型6室・中型9室・大型15室。MXは中型の連絡デッキ。31区画を掲載。基準は docs/design/reference/IMPLEMENTATION_JA.md。現在は原本01（1672 × 941）と02（1774 × 887）の切り出し、仮床補正、小型ラウンジの個別描画。03の美術・操作規範と04のキャラクターは維持。専用背景パックは全マップ未登録。</p>
<p>各マップ左上が原点、右がX正、下がY正。単位はゲーム内座標。床・壁は部屋専用の透過レイヤー。外形は時計回りで末尾から先頭へ閉じ、通路接続部分を開口する。標準は1単位1px、原画案は2倍で分割制作。壁厚と余白は未確定。既存の家具は45個の衝突矩形と小型ラウンジの6物体を採寸。名称は原画の見た目から付けた仮称。背景に焼き込まれた小物は親素材に含め、個別寸法のないものを独立設備として扱わない。</p>
<p>歩行は床・通路の和集合から障害物を除外。中心の余裕20、マップ端23。共通化候補は再利用案であり、縮尺統一は未承認。端末Tの座標は操作点、外形左上は X−52、Y−40。操作点とベントに追加の壁判定なし。扉は閉鎖時だけ中心線の両側122以内で横断を遮断。開口は壁と通路の重複を約1単位間隔で測定。正確な経路頂点は各マップの経路表を参照。</p>`;
for (const m of data)
  html +=
    "<nav>" +
    m.map +
    " " +
    m.rooms
      .map((r) => '<a href="#' + r.code + '">' + r.code + " " + r.name + "</a>")
      .join("") +
    '<a href="#' +
    m.map +
    '">通路設備</a></nav>';
for (const m of data) {
  html +=
    '<h2 id="' +
    m.map +
    '">' +
    m.map +
    "　" +
    size(m.w, m.h) +
    " px</h2><p>原本幅900換算の切り出し X,Y,W,H　" +
    m.crop.join(", ") +
    "　倍率 " +
    m.k +
    "</p><b>共通扉</b><p>" +
    m.gates.map(gate).join("<br>") +
    "</p><b>通路上の設備</b>" +
    items(m.outside) +
    "<details><summary>通路の全頂点と幅</summary>" +
    table(
      "ID|経路|全幅|中心線",
      m.paths.map((q) => [q.code, q.name, q.width, path(q.pts)]),
    ) +
    "</details>";
  for (const r of m.rooms) {
    const { x, y, w, h } = r;
    let svg =
      '<svg viewBox="' +
      [x - 100, y - 100, w + 200, h + 200].join(" ") +
      '"><polygon points="' +
      r.poly.join(" ") +
      '" stroke="#b1cfed" stroke-width="8" fill="#273d55"/>';
    for (const q of r.connections)
      for (const hit of q.hits)
        svg +=
          '<polyline points="' +
          hit.join(" ") +
          '" stroke="#84f5cd" stroke-width="20"/>';
    for (const a of r.items) {
      const [u, v] = a.p,
        f = /^[FL]/.test(a.id);
      svg +=
        '<g fill="' +
        (f ? "#995063" : "#ecb846") +
        '">' +
        (a.hit.startsWith("矩")
          ? `<rect x="${u - a.w / 2}" y="${v - a.h / 2}" width="${a.w}" height="${a.h}"/>`
          : `<ellipse cx="${u}" cy="${v}" rx="${f ? a.w / 2 : 15}" ry="${f ? a.h / 2 : 15}"/>`) +
        `<text x="${u}" y="${v + (f ? 12 : -22)}" text-anchor="middle" fill="white" stroke="#142030" stroke-width="5" paint-order="stroke" font-size="36">${a.id}</text></g>`;
    }
    html +=
      '<article id="' +
      r.code +
      '"><h3>' +
      r.code +
      "　" +
      m.map +
      " ／ " +
      r.name +
      '　<a href="#">一覧へ</a></h3><p>左上 ' +
      pair([x, y]) +
      "　寸法・標準px " +
      size(w, h) +
      "　<b>床・壁の専用原画 各 " +
      size(2 * w, 2 * h) +
      " px</b></p>" +
      svg +
      "</svg><small>赤は障害物、黄は操作点、緑は通路開口</small><p>床・壁の外形　" +
      path(r.poly) +
      "</p>" +
      items(r.items) +
      "<p>妨害復旧対象　" +
      (r.repairs.join("・") || "なし") +
      "　／　関連扉　" +
      (r.doors.map(gate).join("、") || "該当区間なし") +
      "</p>" +
      table(
        "ID|接続・幅|開口の両端 X,Y",
        r.connections.map((q) => [
          q.code,
          q.name + "　幅" + q.width,
          q.hits.map(path).join("<br>") || "室内接続 " + path(q.pts),
        ]),
      ) +
      "</article>";
  }
}
fs.writeFileSync(out + "Orbit-010-Atlas.html", html + "</html>");
console.log(
  "PASS 30 rooms + MX, 51 solids, 24 terminals, 22 vents, 3 calls, 8 ride ends",
  rooms.filter((r) => !r.connections.length).map((r) => r.name),
);
