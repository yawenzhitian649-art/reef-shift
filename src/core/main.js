import { assembly } from "../ui/assembly.js";
import { listRoles } from "../roles/registry.js";
import { maps, nearby } from "../maps/approved.js";
import { draw } from "../ui/render.js";
import { session } from "./session.js?v=021";
import { colors, validName } from "./room.js";
import { controls } from "../input/control.js";
import { lookup, activate } from "../roles/registry.js";
import { checks } from "../tasks/checks.js";
const $ = (s) => document.querySelector(s);
const form = $("form"),
  hud = $("aside"),
  cap = $("form select"),
  code = $("#code"),
  button = $("#pulse"),
  dialog = $("dialog"),
  speed = $("#speed"),
  start = $("#start");
let mode,
  game,
  me,
  state,
  key,
  host,
  solo,
  map = false,
  last = 0,
  noticeEnd = 0,
  previous = "",
  actors = new Map();
for (let i = 4; i <= 15; i++) cap.add(new Option("定員　" + i + "人", i));
const plan = $("#plan"),
  choice = $("#choice");
choice.innerHTML = plan.innerHTML;
choice.onchange = () => game.command({ t: "plan", mapId: +choice.value });
try {
  $("#nick").value =
    localStorage.getItem("orbit.preview.name") || "プレイヤー1";
} catch {}
const fields = listRoles().map((r, i) => {
  let box = document.createElement("div");
  let title = document.createElement("strong");
  title.textContent = r.name + " ／ " + r.description;
  box.append(title);
  $("#book").append(box);
  return ["出現率％", "人数", "再使用秒", "範囲"].map((label, j) => {
    let a = document.createElement("input");
    a.type = "number";
    a.min = 0;
    a.max = [100, 15, 90, 600][j];
    a.step = j === 2 ? 0.5 : 1;
    box.append(label, a);
    a.onchange = () => {
      if (a.checkValidity())
        game.command({
          t: "rules",
          rules: fields.map((row) => row.map((b) => +b.value)),
        });
    };
    return a;
  });
});
function menu(m) {
  plan.hidden = m === "join";
  mode = m;
  $("section").hidden = $("h1").hidden = !!m;
  form.hidden = !m;
  $("strong").textContent =
    { create: "ルーム作成", join: "ルーム参加", solo: "操作練習" }[m] || "";
  code.hidden = code.disabled = m !== "join";
  cap.hidden = m !== "create";
  $("#warning").hidden = m === "solo";
  $("#submit").disabled = false;
  $("p").textContent = "";
}
for (const id of ["create", "join", "solo"])
  $("#" + id).onclick = () => menu(id);
const meetingUI = assembly(
  (m) => game?.command(m),
  () => leave(),
);
const duct = document.createElement("div");
duct.id = "duct";
duct.hidden = true;
hud.append(duct);
for (let dir of [-1, 1]) {
  let b = document.createElement("button");
  b.textContent = dir === 1 ? "次のベント →" : "← 前のベント";
  b.onclick = () => game.command({ t: "vent", dir });
  duct.append(b);
}
$("#report").onclick = () => game.command({ t: "report" });
function leave(error = "") {
  meetingUI.close();
  for (const p of actors.values()) lookup(p.role).onEvent(p, "leave");
  game?.close();
  game = null;
  state = null;
  actors.clear();
  input.reset();
  dialog.close();
  hud.hidden = true;
  $("main").hidden = false;
  map = false;
  previous = "";
  notice("");
  menu();
  $("p").textContent = error;
}
$("#back").onclick = $("#exit").onclick = () => leave();
function notice(s) {
  $("output").textContent = s;
  noticeEnd = performance.now() + 2800;
}
function pulse() {
  const p = actors.get(me);
  if (!p || dialog.open || state.meeting || state.result) return;
  if (map) {
    toggleMap();
    return;
  }
  if (!state.playing) {
    activate(p, performance.now() / 1000);
    return;
  }
  if (state.phase) {
    game.command({ t: "use" });
    return;
  }
  const a = nearby(maps[state.mapId], p);
  if (a.dest) {
    game.command({ t: "use" });
    notice(a.label);
    return;
  }
  if (["ベント", "緊急会議"].includes(a.label)) {
    notice(a.label + "（対戦処理は未実装）");
    return;
  }
  if (a.label !== "通路") {
    if (p.visited.size < 3) p.visited.add(a.label);
    notice(a.label + "を確認");
  }
}
button.onclick = () => {
  const p = actors.get(me);
  if (p?.role === "impostor") {
    game.command({ t: "ability" });
    return;
  }
  if (p && activate(p, performance.now() / 1000)) {
    const rule = state.rules[listRoles().findIndex((r) => r.id === p.role)];
    p.ready = performance.now() / 1000 + rule[2];
    if (p.wave) p.wave.range = rule[3];
  }
};
const use = $("#use");
use.onpointerdown = pulse;
use.onclick = (e) => {
  if (!e.detail) pulse();
};
const input = controls($("#stick"), pulse);
function toggleMap() {
  map = !map;
  hud.classList.toggle("overview", map);
  input.reset();
  $("#map").textContent = map ? "戻る" : "地図";
  previous = "";
}
$("#map").onclick = toggleMap;
$("#settings").onclick = () => {
  input.reset();
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
speed.onchange = () => game.command({ t: "speed", speed: +speed.value });
start.onclick = () => game.command({ t: "start" });
const palette = colors.map((color, i) => {
  const b = document.createElement("button");
  b.style.background = color;
  b.setAttribute("aria-label", "色 " + (i + 1));
  b.onclick = () => game.command({ t: "color", color: i });
  $("#palette").append(b);
  return b;
});
function receive(s, id) {
  me = id;
  if (s.phase !== state?.phase) {
    input.reset();
    if (map) toggleMap();
    dialog.close();
    previous = "";
    if (s.phase === "field" && s.summary) notice(s.summary.msg);
  }
  meetingUI.update(s, id);
  duct.hidden = !(s.vent >= 0);
  $("#report").disabled = !s.report || s.out || s.vent >= 0;

  const changed = !state || state.playing !== s.playing;
  if (changed) {
    actors.clear();
    previous = "";
    if (s.playing) {
      dialog.close();
      if (!solo) notice("配役　" + (lookup(s.job)?.name || "クルー"));
    }
  }
  for (const [i, p] of actors)
    if (!s.list.some((q) => q.id === i)) {
      actors.delete(i);
      notice(p.name + " が退出しました");
    }
  for (const p of s.list) {
    if (!actors.has(p.id)) {
      if (!changed) notice(p.name + " が参加しました");
      actors.set(p.id, {
        ...p,
        role: "echo",
        visited: new Set(),
        ready: 0,
        active: true,
      });
    }
    const o = actors.get(p.id);
    if (
      o.target?.hidden ||
      p.hidden ||
      state?.phase !== s.phase ||
      Math.hypot(o.x - p.x, o.y - p.y) > 350
    )
      Object.assign(o, { x: p.x, y: p.y, steps: p.steps });
    o.target = p;
  }
  const signature =
    s.list.map((p) => p.id + "-" + p.color).join() +
    "/" +
    s.speed +
    "/" +
    s.playing +
    JSON.stringify([s.mapId, s.rules]);
  if (state?.signature !== signature) {
    choice.value = s.mapId;
    choice.disabled = !host || s.playing;
    fields.forEach((row, i) =>
      row.forEach((a, j) => {
        a.value = s.rules[i][j];
        a.disabled = !host || s.playing || listRoles()[i].id === "crew";
      }),
    );
    hud.classList.toggle("playing", s.playing);
    $("#room").textContent =
      key +
      "　" +
      s.list.length +
      "/" +
      s.limit +
      "\n" +
      (solo ? "操作練習" : s.playing ? "船内探索" : "出発デッキ");
    start.hidden = !host || solo || s.playing;
    start.disabled = s.list.length < 4;
    start.textContent = start.disabled
      ? "開始まであと " + (4 - s.list.length) + " 人"
      : "ゲーム開始";
    speed.value = String(s.speed);
    speed.disabled = !host || s.playing;
    palette.forEach((b, i) => {
      const owner = s.list.find((p) => p.color === i);
      b.disabled = s.playing || !!owner;
      b.textContent = owner?.id === me ? "✓" : owner ? "×" : "";
    });
    $("#names").replaceChildren(
      ...s.list.map((p) => {
        const el = document.createElement("span");
        el.style.color = colors[p.color];
        el.textContent =
          (p.id === 0 ? "★ " : "● ") + p.name + (p.id === me ? "（自分）" : "");
        return el;
      }),
    );
  }
  state = { ...s, signature };
}
form.onsubmit = $("#submit").onclick = (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  if ($("#submit").disabled) return;
  const name = $("#nick").value.trim();
  if (!validName(name)) {
    $("p").textContent = "名前を入力してください";
    return;
  }
  $("#submit").disabled = true;
  $("p").textContent = "通信を確立中…";
  try {
    localStorage.setItem("orbit.preview.name", name);
  } catch {}
  hud.classList.remove("overview");
  game = session(
    {
      mode,
      name,
      mapId: +plan.value,
      code: code.value.toUpperCase(),
      limit: +cap.value,
    },
    {
      enter(k, h, l) {
        key = k;
        host = h;
        solo = l;
        $("main").hidden = true;
        hud.hidden = false;
        $("#map").textContent = "地図";
      },
      state: receive,
      fail: leave,
      notice,
      read: () =>
        map || dialog.open || state?.meeting || state?.result
          ? [0, 0]
          : input.read(),
    },
  );
};
function frame(ms) {
  const t = ms / 1000;
  if (state) {
    const k = 1 - Math.exp(-Math.max(0, t - last) * 24);
    for (const p of actors.values()) {
      for (const a of ["x", "y", "steps"]) p[a] += (p.target[a] - p[a]) * k;
      p.moving = Math.abs(p.target.steps - p.steps) > 0.2;
      p.tint = colors[p.target.color];
      p.lift = p.target.lift;
      p.face = p.target.face;
      p.color = p.target.color;
    }
    const p = actors.get(me),
      done = state.playing
        ? [1, 2, 3].map((n) => p.visited.size >= n)
        : [p.steps > 0, !!p.wave],
      wait = Math.max(0, Math.ceil(p.ready - t));
    p.role = state.playing && !solo && lookup(state.job) ? state.job : "echo";
    p.ghost = state.out || state.vent >= 0;
    p.bodies = (state.bodies || []).map((b) => ({
      ...b,
      tint: colors[b.color],
    }));
    button.hidden =
      !state.playing || !lookup(p.role).ability || state.out || state.vent >= 0;
    button.disabled = p.role === "impostor" && state.wait > 0;
    $("footer").textContent = state.playing
      ? maps[state.mapId].roomAt(p.x, p.y)
      : "出発デッキ";
    const signature = done.join() + wait + map;
    if (previous !== signature) {
      $("progress").max = done.length;
      $("#count").textContent =
        "完了したタスクの合計: " +
        done.filter(Boolean).length +
        "/" +
        done.length;
      $("#tasks").innerText = state.playing
        ? "タスク：\n各部屋で使用して点検 (" +
          done.filter(Boolean).length +
          "/3)"
        : checks.map((s, i) => (done[i] ? "✓ " : "○ ") + s).join("\n");
      $("progress").value = done.filter(Boolean).length;
      const role = lookup(p.role);
      button.innerText = map
        ? "閉じる"
        : role.button + "\n" + (wait ? wait + "秒" : role.ability);
      previous = signature;
    }
    if (state.phase) {
      const [n, total] = state.progress;
      $("progress").max = total || 1;
      $("progress").value = n;
      $("#count").textContent = "完了したタスクの合計: " + n + "/" + total;
      const room = maps[state.mapId].roomAt(p.x, p.y);
      const action = nearby(maps[state.mapId], p).label;
      const status =
        state.vent >= 0
          ? "使用でベントから出る"
          : action === "緊急会議" && !state.out && state.calls
            ? "使用で緊急会議"
            : action === "はしご" || action === "移動床"
              ? action
              : action === "ベント" && p.role === "impostor"
                ? "使用でベントへ"
                : p.role === "impostor"
                  ? "クルーに接近してキル"
                  : state.tasks.length >= 3
                    ? "点検完了"
                    : state.tasks.includes(room)
                      ? "この部屋は点検済み"
                      : "異なる3室で使用して点検 " + state.tasks.length + "/3";
      $("#tasks").innerText =
        (state.out ? "観戦中　" : "") + lookup(p.role).name + "　" + status;
      if (p.role === "impostor")
        button.innerText = state.wait ? state.wait + "秒" : "キル";
    }
    if (ms > noticeEnd && $("output").textContent) $("output").textContent = "";
  }
  draw(t, actors, me, state?.playing, map, state?.mapId);
  last = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
