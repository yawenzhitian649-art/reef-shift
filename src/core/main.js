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
function menu(m) {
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
function leave(error = "") {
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
  if (!p || dialog.open) return;
  if (map) {
    toggleMap();
    return;
  }
  activate(p, performance.now() / 1000);
}
button.onpointerdown = pulse;
button.onclick = (e) => {
  if (!e.detail) pulse();
};
const input = controls($("#stick"), pulse);
function toggleMap() {
  map = !map;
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
  const changed = !state || state.playing !== s.playing;
  if (changed) {
    actors.clear();
    previous = "";
    if (s.playing) {
      dialog.close();
      notice("船内探索を開始しました");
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
      actors.set(p.id, { ...p, role: "echo", ready: 0, active: true });
    }
    actors.get(p.id).target = p;
  }
  const signature =
    s.list.map((p) => p.id + "-" + p.color).join() +
    "/" +
    s.speed +
    "/" +
    s.playing;
  if (state?.signature !== signature) {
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
  game = session(
    { mode, name, code: code.value.toUpperCase(), limit: +cap.value },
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
      read: () => (map || dialog.open ? [0, 0] : input.read()),
    },
  );
};
function frame(ms) {
  const t = ms / 1000;
  if (state) {
    const k = 1 - Math.exp(-Math.max(0, t - last) * 24);
    for (const p of actors.values()) {
      for (const a of ["x", "y", "steps"]) p[a] += (p.target[a] - p[a]) * k;
      p.face = p.target.face;
      p.color = p.target.color;
    }
    const p = actors.get(me),
      done = [p.steps > 0, !!p.wave],
      wait = Math.max(0, Math.ceil(p.ready - t));
    const signature = done.join() + wait + map;
    if (previous !== signature) {
      $("#tasks").innerText = checks
        .map((s, i) => (done[i] ? "✓ " : "○ ") + s)
        .join("\n");
      $("progress").value = done.filter(Boolean).length;
      const role = lookup(p.role);
      button.innerText = map
        ? "閉じる"
        : role.button + "\n" + (wait ? wait + "秒" : role.ability);
      previous = signature;
    }
    if (ms > noticeEnd && $("output").textContent) $("output").textContent = "";
  }
  draw(t, actors, me, state?.playing, map);
  last = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
