import { fitControls } from "./controls17.js";
import { jobs, faults, station } from "../tasks/catalog.js";
import { pending, stepText } from "../tasks/panel.js";
import { classic, theme } from "./theme.js";
import { gateName } from "../maps/equipment.js";

const glyphs = [
  "M3 4h4v5H3zm14 11h4v5h-4zM5 9v4q0 5 5 5h7M12 6h8m-4-3v6",
  "M2 5h20v14H2zM2 9h20M6 15h5m4 0h3",
  "M3 9h3l4-4h7v14h-7l-4-4H3zM17 9l4-2v10l-4-2M10 10h3m-3 4h3",
  "M3 4h18l-7 9v6l-4 2v-8zM7 8h10",
  "M4 17L10 8l8 7 3-10M2 17h4v4H2zM8 4h4v4H8zm8 11h4v4h-4z",
  "M6 3v14m-4-4 4 4 4-4m8 8V7m-4 4 4-4 4 4M2 21h8M14 3h8",
  "M3 21V4h11v17M3 11h11M1 21h15m-2-9q4-2 4 3t3 0V8l-3-3",
  "M8 3h8m-6 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8m-6 3h1",
];
const icon = (i) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  glyphs[i] +
  '"/></svg>';
const el = (tag, parent, key) => {
  const n = document.createElement(tag);
  n.id = key;
  parent.append(n);
  return n;
};
export function createJournal(hud, openMap) {
  fitControls();
  const panel = hud.querySelector("article"),
    tasks = panel.querySelector("#tasks"),
    count = panel.querySelector("#count"),
    meter = panel.querySelector("progress");
  const reader = el("section", panel, "journal"),
    flip = el("button", reader, "flipTasks"),
    alert = el("div", reader, "urgent"),
    body = el("div", reader, "jobBody"),
    list = el("div", body, "jobList"),
    info = el("div", body, "taskInfo"),
    dest = el("div", hud, "dest17");
  alert.setAttribute("role", "alert");
  dest.hidden = true;
  let expanded = true,
    selected = -1,
    signature = "",
    done = new Set(),
    order = [],
    blocked = false;
  function toggle() {
    body.hidden = !expanded;
    flip.setAttribute("aria-expanded", String(expanded));
    flip.textContent = expanded ? "収納  ▴" : "展開  ▾";
  }
  toggle();
  flip.onclick = () => {
    expanded = !expanded;
    toggle();
  };
  function select(i) {
    if (blocked || !order.includes(i) || done.has(i)) return;
    selected = i;
    signature = "";
    openMap();
  }
  const rows = jobs.map(([label], i) => {
    let b = el("button", list, "job" + i);
    b.innerHTML =
      icon(i) + "<span><small></small>" + label + "</span><b></b><i></i>";
    b.onclick = () => select(i);
    return b;
  });
  function reset() {
    selected = -1;
    done = new Set();
    signature = "";
    order = [];
    dest.hidden = true;
    reader.hidden = true;
    alert.hidden = true;
    blocked = false;
    panel.classList.remove("lost17");
  }
  reset();
  function update(s, p, solo, map, role, status) {
    if (!s.playing || classic()) {
      if (!reader.hidden) reset();
      p.pin = -1;
      return;
    }
    reader.hidden = false;
    const f = s.fault;
    blocked = f?.id === 1;
    order = blocked ? [] : solo ? jobs.map((_, i) => i) : s.order || [];
    const next = blocked
      ? new Set()
      : solo
        ? p.visited
        : new Set(s.tasks || []);
    if (!order.includes(selected) || next.has(selected)) selected = -1;
    p.pin = selected;
    const total = blocked
      ? [0, 0]
      : solo
        ? [next.size, jobs.length]
        : s.progress;
    const notes = blocked ? "" : (s.power?.notes || []).join("　");
    const key = JSON.stringify([
      s.mapId,
      role.id,
      order,
      [...next],
      total,
      selected,
      map,
      f?.id,
      f?.left,
      f?.count,
      f?.helped,
      status,
      notes,
      order.map((i) => [pending(i), stepText(i)]),
    ]);
    if (key === signature) return;
    signature = key;
    panel.classList.toggle("lost17", blocked);
    count.textContent = blocked
      ? "通信障害　／　受信停止"
      : "船内作業　" + total[0] + " / " + total[1];
    meter.value = 0;
    meter.max = total[1] || 1;
    meter.value = total[0];
    tasks.textContent =
      role.name +
      "　｜　" +
      (blocked ? "信号なし" : order.length ? "作業端末" : "役職端末");
    alert.hidden = !f;
    alert.textContent = f
      ? "⚠ " +
        faults[f.id][0] +
        "　" +
        f.left +
        "秒　" +
        (f.id === 4 ? gateName(f.door) : station(faults[f.id][1], s.mapId)) +
        "　復旧 " +
        f.count +
        "/" +
        f.needed +
        (f.helped ? " 参加済" : "")
      : "";
    info.textContent = blocked
      ? "▥ ▥　通信復旧待ち　▥ ▥"
      : [
          notes,
          status ||
            (!order.length ? role.description : "項目をタップして航行図を表示"),
        ]
          .filter(Boolean)
          .join("　");
    for (const [i, b] of rows.entries()) {
      b.hidden = !order.includes(i);
      if (b.hidden) {
        b.remove();
        b.querySelector("small").textContent = "";
        b.querySelector("b").textContent = "";
        b.querySelector("i").textContent = "";
        b.removeAttribute("data-state");
        continue;
      }
      if (!b.isConnected) list.append(b);
      b.style.order = order.indexOf(i);
      const ok = next.has(i),
        mid = pending(i);
      b.disabled = ok;
      b.dataset.state = ok ? "done" : mid ? "busy" : "new";
      b.querySelector("small").textContent = station(jobs[i][2], s.mapId);
      b.querySelector("b").textContent = ok ? "完了" : stepText(i);
      b.querySelector("i").textContent = ok ? "✓" : mid ? "◐" : "○";
      b.classList.toggle("tracked", i === selected);
      if (ok && !done.has(i) && !blocked)
        b.animate?.(
          [
            { background: "#20e993", color: "#031814" },
            { background: "transparent" },
          ],
          { duration: theme.complete },
        );
    }
    done = new Set(next);
    dest.hidden = !map || selected < 0;
    dest.textContent = dest.hidden
      ? ""
      : "◎　" +
        station(jobs[selected][2], s.mapId) +
        "　／　" +
        jobs[selected][0];
  }
  return { update, reset };
}
