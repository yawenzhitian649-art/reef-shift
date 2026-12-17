import { theme, classic } from "./theme.js";
// ORBIT SHIFT / all pitches, scores and envelopes composed for this project.
const cues = {
  get tap() {
    return classic() ? [760, 1150] : theme.tap;
  },
  get openLog() {
    return theme.openLog;
  },
  get foldLog() {
    return theme.foldLog;
  },
  step: [108, 68],
  task: [430, 645],
  done: [523, 659, 784, 1047],
  fault: [440, 330, 440, 330, 440, 330],
  repair: [392, 587, 784],
  vent: [188, 118, 68],
  report: [622, 466, 622, 311],
  emergency: [392, 784, 392, 784, 392],
  vote: [330, 495, 660],
  tally: [262, 392, 494],
  eject: [698, 587, 466, 392, 294, 196, 147],
  win: [392, 494, 587, 784, 988, 1175, 1568],
  loss: [392, 370, 294, 247, 196, 147],
  launch: [131, 196, 262, 392],
  role: [330, 494, 659],
};
const scores = {
  title: [57, 64, 71, 72, 76, 71, 64, 59, 53, 60, 67, 69, 72, 67, 60, 55],
  lobby: [50, 57, 62, 66, 69, 66, 62, 57, 55, 62, 66, 71, 74, 69, 66, 62],
};
let ctx,
  bus = {},
  track = "title",
  index = 0,
  next = 0,
  last = 0,
  prior;
const volume = { music: 0.32, effects: 0.64 };
function tone(out, time, f, d, g, type = "sine", end = f) {
  const c = out.context,
    o = c.createOscillator(),
    a = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, time);
  o.frequency.exponentialRampToValueAtTime(end, time + d);
  a.gain.setValueAtTime(0, time);
  a.gain.linearRampToValueAtTime(g, time + Math.min(0.012, d / 4));
  a.gain.exponentialRampToValueAtTime(0.0001, time + d);
  o.connect(a).connect(out);
  o.start(time);
  o.stop(time + d + 0.01);
}
export function effect(out, name, t) {
  const quick = ["tap", "task", "step", "openLog", "foldLog"].includes(name),
    alarm = ["report", "emergency", "fault"].includes(name);
  cues[name].forEach((f, i) => {
    const at = t + i * (quick ? 0.026 : alarm ? 0.143 : 0.115);
    tone(
      out,
      at,
      f,
      quick ? 0.087 : alarm ? 0.23 : 0.56,
      quick ? 0.2 : 0.21,
      alarm || name === "step" ? "triangle" : "sine",
      name === "step" || name === "vent"
        ? f * 0.45
        : name === "eject"
          ? f * 0.76
          : f,
    );
    if (!quick) tone(out, at, 2 * f, 0.19, 0.045, "triangle");
  });
}
export function beat(out, name, t, i) {
  const n = scores[name][i % 16],
    f = 440 * 2 ** ((n - 69) / 12);
  tone(out, t, f, 1.08, 0.2);
  tone(out, t, f * 2.004, 0.45, 0.046);
  if (i % 4 === 0) tone(out, t, f / 2, 1.9, 0.23, "triangle");
  if (name === "lobby" && i % 2) tone(out, t, 92, 0.14, 0.16, "triangle", 50);
}
function pump() {
  if (!ctx || !track || ctx.state !== "running") return;
  next = Math.max(ctx.currentTime, next);
  while (next < ctx.currentTime + 0.13) {
    beat(bus.music, track, next, index++);
    next += track === "title" ? 0.435 : 0.31;
  }
}
function music(name) {
  if (track === name) return;
  track = name;
  next = index = 0;
  if (ctx) {
    bus.music.gain.setTargetAtTime(
      name ? volume.music : 0,
      ctx.currentTime,
      0.07,
    );
    pump();
  }
}
export function sound(name) {
  if (ctx && ctx.state === "running")
    effect(bus.effects, name, ctx.currentTime);
}
function unlock() {
  if (!ctx) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      ctx = new Audio();
    } catch {
      return;
    }
    for (const k in volume) {
      bus[k] = ctx.createGain();
      bus[k].gain.value = k === "music" && !track ? 0 : volume[k];
      bus[k].connect(ctx.destination);
    }
    setInterval(pump, 80);
  }
  if (ctx.state !== "running")
    ctx
      .resume()
      .then(pump)
      .catch(() => {});
  else pump();
}
export function audioState(s, id) {
  music(!s ? "title" : s.playing ? null : "lobby");
  if (!s) {
    prior = null;
    return;
  }
  const stage =
    s.stage ||
    (s.result ? (s.result.winners.includes(id) ? "win" : "loss") : null);
  const steps = s.list.find((q) => q.id === id)?.steps || 0;
  if (stage && stage !== prior?.stage) sound(stage);
  if (prior && prior.playing === s.playing) {
    if (s.fault && !prior.fault) sound("fault");
    if (!s.fault && prior.fault && s.phase === "field" && !stage)
      sound("repair");
    if (s.vent !== prior.vent && s.phase === "field" && !stage) sound("vent");
    if (prior.fault?.id !== 1 && s.tasks?.length > prior.done) sound("done");
    if (s.meeting?.voted.includes(id) && !prior.voted) sound("vote");
    if (
      steps > prior.steps &&
      !stage &&
      !s.meeting &&
      !s.out &&
      performance.now() - last > 235
    ) {
      last = performance.now();
      sound("step");
    }
  }
  prior = {
    stage,
    steps,
    playing: s.playing,
    fault: s.fault,
    vent: s.vent,
    done: s.tasks?.length || 0,
    voted: s.meeting?.voted.includes(id),
  };
}
export function audioSetup() {
  const d = document.createElement("dialog");
  d.id = "mixer";
  d.innerHTML = "<h2>音響設定</h2><button>閉じる</button>";
  document.body.append(d);
  d.querySelector("button").onclick = () => d.close();
  for (const k in volume) {
    try {
      const v = localStorage.getItem("orbit-" + k);
      if (v !== null && +v >= 0 && +v <= 1) volume[k] = +v;
    } catch {}
    const label = document.createElement("label");
    label.innerHTML =
      (k === "music" ? "BGM" : "効果音") +
      ' <b></b><input type="range" min="0" max="100" id="' +
      k +
      '">';
    const el = label.querySelector("input");
    el.value = Math.round(100 * volume[k]);
    el.oninput = () => {
      volume[k] = el.value / 100;
      label.querySelector("b").textContent = el.value + "%";
      if (ctx)
        bus[k].gain.setTargetAtTime(
          k === "music" && !track ? 0 : volume[k],
          ctx.currentTime,
          0.02,
        );
      try {
        localStorage.setItem("orbit-" + k, volume[k]);
      } catch {}
    };
    el.oninput();
    el.onchange = () => sound("done");
    d.querySelector("button").before(label);
  }
  for (const b of document.querySelectorAll(".audioOpen"))
    b.onclick = () => d.showModal();
  document.addEventListener(
    "pointerdown",
    (e) => {
      unlock();
      if (e.target.closest("#flipTasks"))
        sound(
          e.target.closest("#flipTasks").getAttribute("aria-expanded") ===
            "true"
            ? "foldLog"
            : "openLog",
        );
      else if (e.target.closest("#console .rack")) sound("task");
      else if (e.target.closest("button:enabled")) sound("tap");
    },
    true,
  );
  document.addEventListener("keydown", unlock, true);
}
