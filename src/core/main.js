import { createJournal } from "../ui/journal.js";
import { classic } from "../ui/theme.js";
import { badge } from "../ui/icons.js";
import { powers } from "../ui/power.js";
import { actor, loaded, warmDeck } from "../ui/art.js";
import { audioState, audioSetup, sound } from "../ui/audio.js";
audioSetup();
import { inReach, gateName } from "../maps/equipment.js";
import { resetRecords, pending } from "../tasks/panel.js";
import { menuPanel, busy, dismiss, sync } from "../tasks/panel.js";
import { jobs, station, faults } from "../tasks/catalog.js";
import { settings } from "../ui/settings.js";
import { installProbe } from "../ui/probe.js";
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
const syncSettings = settings((m) => game.command(m));
plan.addEventListener("change", () => warmDeck(maps[+plan.value]));
function menu(m) {
  warmDeck(m === "solo" || m === "create" ? maps[+plan.value] : null);
  plan.hidden = m === "join";
  $("#practice").hidden = m !== "solo";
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
const powersUI = powers(
  hud,
  (m) => game?.command(m),
  () => input.reset(),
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
function action(el, fn) {
  el.onpointerdown = (e) => {
    if (e.button === 0 && !el.disabled) fn();
  };
  el.onclick = (e) => {
    if (!e.detail && !el.disabled) fn();
  };
}
action($("#report"), () => game.command({ t: "report" }));
function leave(error = "") {
  journal.reset();
  hud.classList.remove("overview");
  audioState(null);
  document.querySelector("#probe")?.close();
  powersUI.update(null, null);
  meetingUI.close();
  for (const p of actors.values()) lookup(p.role).onEvent(p, "leave");
  game?.close();
  game = null;
  dismiss();
  resetRecords();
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
const waiting = document.createElement("dialog");
waiting.id = "recovery";
waiting.innerHTML = "<h2>通信を復旧中</h2><div></div><button>退出</button>";
waiting.oncancel = (e) => e.preventDefault();
waiting.querySelector("button").onclick = () => leave();
document.body.append(waiting);
const ops = document.createElement("button");
ops.id = "ops";
const recruit = document.createElement("button");
recruit.id = "recruitAction";
badge(recruit, lookup("sidekick"));
recruit.hidden = true;
recruit.onclick = () => game.command({ t: "recruit" });
hud.append(recruit);
ops.hidden = true;
hud.append(ops);
function openPanel(lab) {
  input.reset();
  const p = actors.get(me);
  return menuPanel(
    state,
    p.target,
    (m) => game.command(m),
    (msg, currentJob) => {
      if (solo && currentJob !== undefined && msg === "操作完了")
        p.visited.add(currentJob);
      if (msg === "操作完了")
        sound(currentJob === undefined ? "repair" : "done");
      notice(msg);
    },
    lab,
  );
}
ops.onclick = () => openPanel(true);
function pulse() {
  const p = actors.get(me);
  if (
    !p ||
    busy() ||
    powersUI.busy() ||
    state?.stage ||
    dialog.open ||
    state.meeting ||
    state.result
  )
    return;
  if (map) {
    toggleMap();
    return;
  }
  if (!state.playing) {
    activate(p, performance.now() / 1000);
    return;
  }
  const a = nearby(maps[state.mapId], p);
  if (
    state.vent >= 0 ||
    a.dest ||
    (state.phase &&
      ((a.label === "緊急会議" && !state.out && state.calls && !state.fault) ||
        (a.label === "ベント" && state.power?.canVent)))
  )
    return game.command({ t: "use" });
  if (state.phase && !state.power?.canTask) return;
  if (!openPanel(false)) notice("ここに対象設備はありません");
}
action(button, () => {
  const p = actors.get(me);
  if (state?.phase) {
    game.command({ t: "ability" });
    return;
  }
  if (p && activate(p, performance.now() / 1000)) {
    const rule = state.rules[listRoles().findIndex((r) => r.id === p.role)];
    if (!solo) p.ready = performance.now() / 1000 + rule[2];
    if (p.wave) p.wave.range = rule[3];
  }
});
const use = $("#use");
use.onpointerdown = pulse;
use.onclick = (e) => {
  if (!e.detail) pulse();
};
const input = controls(
  $("#stick"),
  pulse,
  () => {
    game?.stop();
    const p = actors.get(me);
    if (p?.target) {
      for (const key of ["x", "y", "steps"]) p[key] = p.target[key];
    }
  },
  () =>
    map ||
    busy() ||
    powersUI.busy() ||
    state?.stage ||
    dialog.open ||
    state?.meeting ||
    state?.result,
);
function toggleMap() {
  map = !map;
  hud.classList.toggle("overview", map);
  input.reset();
  $("#map").textContent = map ? "戻る" : "地図";
  previous = "";
}
$("#map").onclick = toggleMap;
const journal = createJournal(hud, () => {
  if (!map) toggleMap();
});
$("#suit").onclick = () => {
  $("#settings").click();
  $('[data-page="crewTab"]').click();
};
$("#bayExit").onclick = () => leave();
$("#flight").onclick = () => {
  $("#settings").click();
  $('[data-page="general"]').click();
};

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
  audioState(s, id);
  if (!s.playing && (s.mapId !== state?.mapId || state?.playing))
    warmDeck(maps[s.mapId]);
  if (s.playing && state?.playing && s.job !== state.job) {
    dismiss();
    journal.reset();
    resetRecords();
    notice("役職変更　" + lookup(s.job).name);
  }
  recruit.hidden = !(
    s.phase === "field" &&
    s.recruitLeft !== undefined &&
    !s.out &&
    !s.stage
  );
  recruit.textContent = "勧誘　残り " + (s.recruitLeft || 0);
  if (!recruit.hidden) {
    const cap = s.rules[listRoles().findIndex((r) => r.id === s.job)][4];
    recruit.disabled = !!(s.wait || !s.recruitLeft || (cap && s.uses >= cap));
  }
  me = id;
  if (!s.playing) {
    resetRecords();
    journal.reset();
  }
  sync(s);
  ops.hidden = !(
    solo ||
    (s.phase === "field" && lookup(s.job).sabotage && !s.out && s.vent < 0)
  );
  ops.disabled = !!(s.fault || s.cd);
  ops.textContent = solo ? "設備テスト" : s.cd ? "妨害 " + s.cd + "秒" : "妨害";

  if (s.phase !== state?.phase) {
    input.reset();
    if (map) toggleMap();
    dialog.close();
    previous = "";
    if (s.phase === "field" && s.summary && !s.stage)
      notice(s.summary.msg + (s.summary.ballots ? "　設定で投票先を確認" : ""));
  }
  if (
    state?.summary?.msg !== s.summary?.msg ||
    state?.turn !== s.turn ||
    state?.phase !== s.phase
  ) {
    const last = $("#lastVote");
    last.hidden = !s.summary;
    const name = (id) =>
      id === -1
        ? "スキップ"
        : (s.list.find((p) => p.id === id)?.name || "退出") + " #" + id;
    if (s.summary)
      last.querySelector("pre").textContent = [
        s.summary.msg,
        ...s.summary.scores.map(([id, n]) => name(id) + "　" + n + "票"),
        ...(s.summary.ballots || []).map(([a, b]) => name(a) + " → " + name(b)),
      ].join("\n");
  }
  meetingUI.update(s, id);
  powersUI.update(s, id);
  duct.hidden = !(s.vent >= 0);
  $("#report").disabled = !s.report || s.out || s.vent >= 0;

  const changed = !state || state.playing !== s.playing;
  if (changed) {
    actors.clear();
    previous = "";
    if (s.playing) {
      dialog.close();
      if (!solo && !s.stage)
        notice("配役　" + (lookup(s.job)?.name || "クルー"));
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
    s.list.map((p) => p.id + "-" + p.color + "-" + !!p.offline).join() +
    "/" +
    s.speed +
    "/" +
    s.playing +
    JSON.stringify([s.mapId, s.rules, s.options]);
  if (state?.signature !== signature) {
    choice.value = s.mapId;
    choice.disabled = !host || s.playing;
    syncSettings(s, !host || s.playing);
    hud.classList.toggle("playing", s.playing);
    $("#room").textContent =
      key +
      "　" +
      s.list.length +
      "/" +
      s.limit +
      "\n" +
      (solo ? "操作練習" : s.playing ? "船内探索" : "出発デッキ");
    $("#flight").textContent =
      (host ? "航行設定　" : "航行先　") +
      choice.selectedOptions[0].textContent;
    start.hidden = !host || solo || s.playing;
    const absent = s.list.filter((q) => q.offline);
    start.disabled = s.list.length < 4 || !!absent.length;
    if (absent.length)
      notice(absent.map((q) => q.name).join("、") + " の復帰待ち");
    start.textContent = absent.length
      ? "復帰待ち " + absent.length + "人"
      : start.disabled
        ? "開始まであと " + (4 - s.list.length) + " 人"
        : "ゲーム開始";
    speed.value = String(s.speed);
    speed.disabled = !host || s.playing;
    const mine = s.list.find((q) => q.id === me);
    if (mine)
      loaded.then(() => {
        const ctx = $("#suitPreview").getContext("2d");
        ctx.clearRect(0, 0, 200, 210);
        ctx.save();
        ctx.scale(1.8, 1.8);
        actor(ctx, { ...mine, x: 56, y: 103, face: 1 }, colors[mine.color]);
        ctx.restore();
        $("#suitName").textContent = mine.name;
      });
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
          (p.id === 0 ? "★ " : "● ") +
          p.name +
          (p.offline ? "（復帰待ち）" : "") +
          (p.id === me ? "（自分）" : "");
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
      wait(seconds) {
        if (!seconds) {
          waiting.close();
          return;
        }
        if (!waiting.open) {
          input.reset();
          dismiss();
          powersUI.close();
          waiting.showModal();
        }
        waiting.querySelector("div").textContent =
          "元の席に再接続しています　残り " + seconds + " 秒";
      },
      state: receive,
      fail: leave,
      notice,
      read: () =>
        map ||
        busy() ||
        powersUI.busy() ||
        state?.stage ||
        dialog.open ||
        state?.meeting ||
        state?.result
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
      p.name = p.target.name;
    }
    const p = actors.get(me),
      done = state.playing
        ? jobs.map((_, i) => i + 1).map((n) => p.visited.size >= n)
        : [p.steps > 0, !!p.wave],
      wait = Math.max(0, Math.ceil(p.ready - t));
    p.role = solo
      ? $("#practice").value
      : lookup(state.job)
        ? state.job
        : "crew";
    p.vision = state.vision;
    p.power = state.power;
    p.targets = solo
      ? jobs.flatMap((_, i) => (p.visited.has(i) ? [] : [i]))
      : (state.order || []).filter((i) => !state.tasks.includes(i));
    p.closed = state.fault?.id === 4 ? state.fault.door : -1;
    if (state.phase && state.effect > 0 && state.origin) {
      const rule = state.rules[listRoles().findIndex((r) => r.id === p.role)];
      p.wave = {
        x: state.origin[0],
        y: state.origin[1],
        range: rule[3],
        duration: rule[5],
        time: t - rule[5] + state.effect / 1000,
      };
    } else if (state.phase) p.wave = null;
    p.ghost = state.out || state.vent >= 0;
    p.bodies = (state.bodies || []).map((b) => ({
      ...b,
      tint: colors[b.color],
    }));
    if (button.dataset.job !== p.role) {
      badge(
        button,
        lookup(p.role).sabotage ? lookup("impostor") : lookup(p.role),
      );
      button.dataset.job = p.role;
      badge($("#tasks"), lookup(p.role));
    }
    button.hidden =
      !state.playing || !lookup(p.role).ability || state.out || state.vent >= 0;
    const budget =
      lookup(p.role).sabotage && p.role !== "impostor"
        ? 0
        : state.rules[listRoles().findIndex((r) => r.id === p.role)][4];
    const empty = budget > 0 && state.uses >= budget;
    button.disabled = state.phase
      ? state.wait > 0 || empty || state.inRange === false
      : wait > 0;
    const roomText = state.playing
      ? maps[state.mapId].roomAt(p.x, p.y)
      : "出発デッキ";
    if ($("footer").textContent !== roomText)
      $("footer").textContent = roomText;
    const legacy = classic() || !state.playing;
    let hint = "";
    const signature = done.join() + wait + map;
    if (previous !== signature) {
      if (legacy) {
        $("progress").max = done.length;
        $("#count").textContent =
          "完了したタスクの合計: " +
          done.filter(Boolean).length +
          "/" +
          done.length;
        $("#tasks").innerText = state.playing
          ? "タスク：\n各室で使用・設備テスト (" +
            done.filter(Boolean).length +
            "/" +
            jobs.length +
            ")"
          : checks.map((s, i) => (done[i] ? "✓ " : "○ ") + s).join("\n");
        $("progress").value = done.filter(Boolean).length;
      }
      const role = lookup(p.role);
      button.innerText = map ? "閉じる" : wait ? wait + "秒" : role.ability;
      previous = signature;
    }
    if (state.phase) {
      const [n, total] = state.progress;
      if (legacy) {
        $("progress").max = total || 1;
        $("progress").value = n;
        $("#count").textContent = "完了したタスクの合計: " + n + "/" + total;
      }
      const room = maps[state.mapId].roomAt(p.x, p.y);
      const action = nearby(maps[state.mapId], p).label;
      const status =
        state.vent >= 0
          ? "使用でベントから出る"
          : action === "緊急会議" && !state.fault && !state.out && state.calls
            ? state.meetingWait
              ? "会議まで " + state.meetingWait + "秒"
              : "使用で緊急会議"
            : action === "はしご" || action === "移動床"
              ? action
              : action === "ベント" && state.power?.canVent
                ? "使用でベントへ"
                : lookup(p.role).sabotage
                  ? "クルーに接近してキル"
                  : state.earned
                    ? "独自勝利確定・観戦中"
                    : !lookup(p.role).tasks
                      ? lookup(p.role).description
                      : state.tasks.length === state.order.length
                        ? "完了"
                        : "設備に近づいて使用";
      hint = status;
      if (legacy) {
        const f = state.fault;
        const alert = f
          ? faults[f.id][0] +
            " " +
            f.left +
            "秒　" +
            (f.id === 4
              ? gateName(f.door) + "・遠隔解錠"
              : station(faults[f.id][1], state.mapId)) +
            "　復旧 " +
            f.count +
            "/" +
            f.needed +
            (f.helped ? " 参加済" : " 使用") +
            "\n"
          : "";
        const todo = state.order
          .filter((i) => !state.tasks.includes(i))
          .map((i) => {
            const where = station(jobs[i][2], state.mapId);
            return (
              (inReach(maps[state.mapId], p, i) ? "▶ " : "") +
              (i + 1) +
              " " +
              where +
              "　" +
              jobs[i][0] +
              (pending(i) ? "・途中" : "")
            );
          })
          .join("\n");
        $("#tasks").innerText =
          (state.power?.notes.join("　") || "") +
          (state.power?.notes.length ? "\n" : "") +
          alert +
          (state.out ? "観戦中　" : "") +
          lookup(p.role).name +
          "　" +
          (f?.id === 1 ? "通信断" : status + "\n" + todo);
        if (f?.id === 1) {
          $("#count").textContent = "通信断";
          $("progress").value = 0;
        }
      }
      if (!button.hidden)
        button.innerText = empty
          ? "使用済み"
          : state.wait
            ? state.wait + "秒"
            : state.inRange === false
              ? "範囲外"
              : "" +
                " " +
                lookup(p.role).ability +
                (budget ? " 残" + (budget - state.uses) : "");
    }
    for (const control of [button, $("#power")])
      if (control && !control.hidden) {
        const cool = String(control.textContent.includes("秒"));
        if (control.dataset.cooling !== cool) control.dataset.cooling = cool;
      }
    journal.update(state, p, solo, map, lookup(p.role), hint);
    if (ms > noticeEnd && $("output").textContent) $("output").textContent = "";
  }
  draw(t, actors, me, state?.playing, map, state?.mapId);
  last = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
installProbe();
