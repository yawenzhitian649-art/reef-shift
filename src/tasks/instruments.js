// Artwork in a 600 x 340 logical plane. All operation targets are real touch controls.
const ink = "#151624",
  metal = "url(#steel)",
  dark = "url(#iron)",
  gold = "url(#gold)",
  glass = "url(#glass)",
  mint = "#69ffd0";
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const rect = (x, y, w, h, f, r = 8, s = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke-width="${s}"/>`;
const dot = (x, y, r, f, s = 4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${s}"/>`;
const path = (d, f = "none", stroke = ink, w = 4) =>
  `<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`;
const txt = (x, y, t, size = 16, color = "#deeee6") =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" stroke="none" font-size="${size}" font-family="monospace" font-weight="bold">${t}</text>`;
const group = (x, y, body, deg = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${deg})">${body}</g>`;
const cable = (d, col, w = 17) =>
  path(d, "none", ink, w + 7) +
  path(d, "none", col, w) +
  `<g transform="translate(0 -3)" opacity=".5">${path(d, "none", "#fff", w * 0.23)}</g>`;
const screw = (x, y) =>
  dot(x, y, 8, metal, 3) +
  path("M" + (x - 4) + " " + (y + 3) + "l8 -6", "none", ink, 2);
const grad = (id, colors) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="' + c + '"/>').join("")}</linearGradient>`;
const defs =
  "<defs>" +
  grad("steel", ["#f2f3ea", "#b2bccc", "#8696a8", "#667180"]) +
  grad("iron", ["#646476", "#3d4154", "#252837"]) +
  grad("gold", ["#fff6a0", "#ffbe3a", "#dd7624"]) +
  grad("glass", ["#102333", "#153d50", "#17616a"]) +
  '<pattern id="stripe" width="30" height="28" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">' +
  rect(0, 0, 30, 28, "#292733", 0, 0) +
  rect(0, 0, 14, 28, "#f6b531", 0, 0) +
  "</pattern></defs>";
const base =
  rect(1, 1, 598, 338, dark, 20, 6) +
  rect(10, 10, 580, 320, "#2a2938", 15, 3) +
  repeat(4, (i) => screw(i % 2 ? 580 : 20, i < 2 ? 20 : 320));
const grid =
  repeat(15, (i) =>
    path("M" + (20 + i * 40) + " 16v308", "none", "#61b1ac44", 1),
  ) +
  repeat(8, (i) =>
    path("M15 " + (30 + i * 40) + "h570", "none", "#61b1ac44", 1),
  );
const points = [
  [318, 73],
  [87, 225],
  [501, 96],
  [431, 243],
  [184, 124],
];
const colors = ["#44bafa", "#fb784b", "#98e65b", "#c97aff"];
function wire(m) {
  const order = [2, 0, 3, 1];
  let s = repeat(14, (i) =>
    cable(
      "M" + (120 + i * 26) + " 0q" + (i % 2 ? 65 : -54) + " 146 0 340",
      ["#424454", "#51414a", "#3b4547"][i % 3],
      15,
    ),
  );
  s += rect(18, 21, 79, 298, metal) + rect(502, 21, 79, 298, metal);
  for (let i = 0; i < 4; i++) {
    const y = 55 + i * 76,
      b = 55 + order.indexOf(i) * 76;
    s +=
      cable("M0 " + y + "H124", colors[i], 24) +
      cable("M476 " + b + "H600", colors[i], 24);
    for (const [x, t] of [
      [94, y],
      [506, b],
    ])
      s += rect(x - 27, t - 29, 54, 58, dark) + dot(x, t, 21, ink, 2);
    if (m.pairs?.includes(i))
      s += cable(
        "M122 " + y + "C240 " + y + " 350 " + b + " 478 " + b,
        colors[i],
        19,
      );
    else
      s +=
        rect(126, y - 8, 26, 16, gold, 3) + rect(451, b - 9, 22, 18, gold, 3);
  }
  return s;
}
function tubes(m) {
  let s =
    rect(49, 22, 502, 215, glass, 24) +
    rect(73, 38, 454, 18, metal) +
    rect(75, 180, 450, 45, dark);
  for (let i = 0; i < 5; i++) {
    const x = 116 + i * 92,
      h = Math.min(95, Math.max(0, (m.percent || 0) * 1.7 - i * 16)),
      fill = i === m.odd ? "#ff633d" : "#28d8f1";
    s += group(
      x,
      0,
      rect(-10, 51, 20, 24, metal, 4) +
        rect(-25, 92, 50, 126, "#a1d2e184", 24) +
        rect(-20, 213 - h, 40, h, fill, Math.min(20, h / 2), 0) +
        rect(-31, 86, 62, 16, "#d7f6ff", 6) +
        rect(-16, 108, 6, 77, "#f2ffffb0", 3, 0) +
        repeat(4, (j) => rect(6, 115 + j * 18, 13, 2, "white", 0, 0)) +
        txt(0, 244, "0" + (i + 1), 14) +
        dot(0, 78, 5, fill, 1),
    );
  }
  return s;
}
function turbine(v, radio) {
  if (radio) {
    const trace = (f) =>
      Array.from(
        { length: 158 },
        (_, i) =>
          (i ? "L" : "M") + (65 + 3 * i) + " " + (120 + 48 * Math.sin(i * f)),
      ).join("");
    return (
      rect(40, 30, 520, 174, glass, 16) +
      grid +
      path(trace(0.215), "none", "#ffd164", 4) +
      path(trace(v * 0.0025), "none", mint, 4) +
      txt(300, 57, "PHASE  /  86 MHz", 16, mint)
    );
  }
  return (
    rect(32, 25, 536, 184, metal, 20) +
    repeat(2, (i) =>
      group(
        165 + i * 270,
        117,
        dot(0, 0, 80, dark) +
          dot(0, 0, 66, "#152536") +
          repeat(10, (j) =>
            group(
              0,
              0,
              path(
                "M-6 -20 Q-40 -46 -11 -62 L10 -61 Q-9 -44 10 -20 Z",
                i ? "#74e2d5" : "#fba552",
                ink,
                3,
              ),
              36 * j + (i ? 72 : v) * 2,
            ),
          ) +
          dot(0, 0, 24, metal) +
          dot(0, 0, 10, i ? mint : gold),
      ),
    ) +
    rect(266, 50, 68, 130, dark) +
    repeat(9, (i) =>
      rect(278, 160 - i * 12, 44, 8, i < v / 11 ? mint : "#191d2e", 2, 1),
    )
  );
}
function tank(m) {
  const h = (m.percent || 0) * 1.75;
  return (
    cable("M198 79V46Q198 26 230 26H417Q460 26 460 63V105", "#687383", 30) +
    rect(67, 60, 261, 251, gold, 38) +
    rect(81, 84, 233, 206, dark, 24) +
    rect(97, 97, 201, 181, glass, 16) +
    rect(102, 274 - h, 191, h, "#ffad16", 8, 0) +
    rect(102, 270 - h, 191, 6, "#fff4a0", 2, 0) +
    repeat(9, (i) =>
      rect(105, 113 + i * 18, i % 2 ? 19 : 32, 3, "#e5faff", 0, 0),
    ) +
    rect(164, 44, 70, 35, metal) +
    rect(67, 69, 261, 17, "url(#stripe)", 5) +
    rect(68, 286, 259, 16, "url(#stripe)", 4) +
    txt(206, 197, Math.round(m.percent || 0) + "%", 34) +
    dot(458, 135, 79, metal) +
    dot(458, 135, 65, "#ffefd3") +
    repeat(11, (i) =>
      group(
        458,
        135,
        rect(-2, -57, 4, 12, i > 8 ? "#ec422d" : ink, 1, 0),
        i * 24 - 120,
      ),
    ) +
    group(
      458,
      135,
      path("M-5 5L0 -49L5 5Z", "#f73e32", ink, 2),
      -120 + (m.percent || 0) * 2.4,
    ) +
    dot(458, 135, 10, dark) +
    txt(457, 174, "FUEL", 15, ink)
  );
}
function screen(key, m, buttons) {
  const v = Number(m.value ?? 10);
  switch (key) {
    case "task-0":
      return wire(m);
    case "task-1":
      return (
        rect(46, 35, 508, 266, metal, 18) +
        rect(64, 54, 472, 61, glass) +
        txt(190, 94, "ORBIT   //   ID-01", 22, mint) +
        repeat(4, (i) => dot(402 + i * 31, 84, 10, i ? "#202d36" : mint, 2)) +
        rect(65, 130, 470, 118, dark) +
        repeat(6, (i) =>
          path(
            "M" + (227 + i * 38) + " 158l20 30 -20 30",
            "none",
            "#ffca66",
            8,
          ),
        ) +
        rect(72, 254, 456, 23, "url(#stripe)", 4)
      );
    case "task-2":
      return turbine(v, false);
    case "task-3":
      return (
        rect(38, 18, 524, 304, metal, 25) +
        rect(59, 35, 482, 270, "#111f2b") +
        repeat(22, (i) => rect(66 + i * 22, 42, 7, 256, "#5a6a77", 2, 1)) +
        repeat(14, (i) => rect(66, 42 + i * 19, 466, 6, "#89939c", 2, 1)) +
        [0, 2, 5, 7, 8, 11]
          .map((i) =>
            m.clean?.includes(i)
              ? ""
              : group(
                  123 + (i % 4) * 118,
                  86 + Math.floor(i / 4) * 84,
                  path(
                    "M-33 20Q-31 -28 31 -29Q39 18 -33 20Z",
                    i % 2 ? "#fab547" : "#92c95e",
                  ) + path("M-40 27L15 -15", "none", "#53401e", 4),
                  i * 43,
                ),
          )
          .join("")
      );
    case "task-4":
      return (
        rect(15, 12, 570, 316, glass, 20) +
        grid +
        repeat(39, (i) =>
          dot(
            35 + ((i * 167) % 525),
            30 + ((i * 97) % 270),
            (i % 3) + 1,
            "#adfaf3",
            0,
          ),
        ) +
        dot(306, 168, 125, "none", 1) +
        dot(306, 168, 75, "none", 1) +
        path(
          [1, 4, 0, 3, 2]
            .slice(0, m.n || 0)
            .map((i, j) => (j ? "L" : "M") + points[i].join(" "))
            .join(" "),
          "none",
          mint,
          6,
        ) +
        repeat(5, (i) =>
          dot(...points[i], 31, buttons[i]?.disabled ? mint : gold),
        )
      );
    case "task-5":
      return (
        cable("M146 144H454", "#62b4d2", 30) +
        repeat(2, (i) =>
          group(
            55 + i * 340,
            36,
            rect(0, 0, 150, 169, metal, 16) +
              repeat(
                3,
                (j) =>
                  rect(12, 12 + 42 * j, 126, 36, dark) +
                  dot(27, 30 + j * 42, 6, mint, 1) +
                  repeat(7, (k) =>
                    rect(47 + k * 12, 21 + j * 42, 6, 17, ink, 1, 0),
                  ),
              ) +
              txt(75, 154, i ? "ORBIT" : "LOCAL", 17, ink),
          ),
        ) +
        repeat(3, (i) =>
          group(
            258 + i * 42,
            143,
            path("M-9 -16L7 0L-9 16", "none", "#fffba7", 7),
            m.up ? 0 : 180,
          ),
        )
      );
    case "task-6":
      return tank(m);
    case "task-7":
      return tubes(m);
    case "repair-0":
      return repeat(4, (i) =>
        group(
          108 + i * 128,
          0,
          cable("M0 0V340", colors[i], 22) +
            rect(-51, 39, 102, 262, metal, 12) +
            rect(-35, 94, 70, 154, ink, 15) +
            dot(0, 68, 14, buttons[i].disabled ? mint : "#ff5a48") +
            rect(-25, buttons[i].disabled ? 104 : 167, 50, 70, dark) +
            rect(
              -40,
              buttons[i].disabled ? 103 : 210,
              80,
              26,
              buttons[i].disabled ? mint : gold,
            ),
        ),
      );
    case "repair-1":
      return turbine(v, true);
    case "repair-2":
      return (
        repeat(2, (i) =>
          group(
            135 + i * 330,
            29,
            rect(-56, 15, 112, 162, metal, 38) +
              rect(-56, 52, 112, 86, glass) +
              txt(0, 109, "O₂", 38, mint) +
              rect(-20, 0, 40, 25, gold),
          ),
        ) +
        rect(212, 60, 176, 112, glass) +
        txt(300, 128, "4 1 3 2", 33, mint) +
        rect(45, 212, 510, 106, metal, 14)
      );
    case "repair-3":
      return (
        cable("M0 168H600", "#8192a6", 58) +
        repeat(3, (i) =>
          group(
            119 + 181 * i,
            169,
            cable("M0 -170V170", "#a1aebf", 41) +
              dot(0, 0, 72, dark) +
              dot(0, 0, 60, ink) +
              group(
                0,
                0,
                repeat(6, (k) =>
                  group(0, 0, rect(-7, -63, 14, 63, metal, 3, 2), 60 * k),
                ) + dot(0, 0, 30, buttons[i].disabled ? mint : gold),
                buttons[i].disabled ? 25 : 0,
              ) +
              path(
                "M-64 0A64 64 0 1 1 64 0A64 64 0 1 1 -64 0",
                "none",
                buttons[i].disabled ? mint : "#f46147",
                14,
              ),
          ),
        )
      );
    case "repair-4":
      return (
        rect(51, 26, 498, 279, metal, 12) +
        repeat(
          2,
          (i) =>
            rect(74 + 227 * i, 45, 222, 239, dark, 6) +
            rect(90 + 227 * i, 57, 192, 44, glass) +
            rect(74 + 227 * i, 211, 222, 26, "url(#stripe)"),
        ) +
        repeat(3, (i) =>
          group(
            153 + i * 147,
            160,
            rect(-62, -43, 124, 86, metal) +
              dot(0, -29, 8, buttons[i].disabled ? mint : "#ff5d57", 2) +
              rect(-51, 17, 102, 17, buttons[i].disabled ? mint : gold, 4),
          ),
        )
      );
  }
}
export function install(box, key, memo) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 600 340");
  svg.classList.add("instrument");
  box.prepend(svg);
  const update = () => {
    if (!svg.isConnected) return;
    const buttons = Array.from(box.querySelectorAll("button"));
    const art = screen(key, memo, buttons);
    if (key === "task-4")
      buttons.forEach((b, i) => {
        b.style.left = points[i][0] / 6 + "%";
        b.style.top = points[i][1] / 3.4 + "%";
      });
    svg.innerHTML =
      defs +
      '<g stroke="' +
      ink +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      base +
      art +
      "</g>";
  };
  box.redraw = update;
  box.addEventListener("click", update);
  box.addEventListener("input", update);
  update();
}
