import { sound } from "../ui/audio.js";
import { install } from "./instruments.js";
import { faultMap } from "../ui/equipment.js";
import { inReach } from "../maps/equipment.js";
import { maps } from "../maps/approved.js";
let records = {},
  memo = {};
export function resetRecords() {
  records = {};
}
export function pending(id) {
  return !!records[id];
}
import { jobs, faults, available, station } from "./catalog.js";
const panel = document.createElement("dialog");
panel.id = "console";
document.body.append(panel);
let timer, token;
export function dismiss() {
  clearInterval(timer);
  token?.pause?.();
  panel.close();
  token = null;
}
panel.oncancel = dismiss;
export const busy = () => panel.open;
export function sync(s) {
  if (
    token &&
    (!s.playing ||
      (s.phase && s.phase !== "field") ||
      (token.repair && s.fault?.stamp !== token.stamp) ||
      (!token.repair && s.fault?.id === 1) ||
      s.out !== token.out)
  )
    dismiss();
}
function node(tag, text = "", parent = panel) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function btn(label, fn, parent) {
  const b = node("button", label, parent);
  b.onclick = fn;
  return b;
}
function screen(title, hint) {
  delete panel.dataset.panel;
  clearInterval(timer);
  panel.replaceChildren();
  btn("閉じる ×", dismiss).className = "shut";
  node("h2", title);
  node("p", hint);
  const box = node("div");
  box.className = "rack";
  if (!panel.open) panel.showModal();
  return box;
}
function meter(box) {
  const bar = node("progress", "", box);
  bar.max = 100;
  bar.value = memo.percent || 0;
  return bar;
}
function run(ms, bar, done) {
  clearInterval(timer);
  const start = performance.now() - ((memo.percent || 0) * ms) / 100;
  timer = setInterval(() => {
    bar.value = ((performance.now() - start) * 100) / ms;
    memo.percent = bar.value;
    bar.parentElement?.redraw?.();
    if (bar.value >= 100) {
      clearInterval(timer);
      done();
    }
  }, 50);
}
function dial(box, done, target, label) {
  const read = node("strong", "", box),
    slider = node("input", "", box);
  slider.type = "range";
  slider.value = memo.value ?? 10;
  const check = btn(
    "固定",
    () =>
      Math.abs(+slider.value - target) <= 3
        ? done()
        : (check.textContent = "目標に合わせて再試行"),
    box,
  );
  slider.oninput = () => {
    memo.value = slider.value;
    read.textContent = label + "　" + slider.value + " / " + target;
    check.textContent = "固定";
  };
  slider.oninput();
}
function sequence(box, done, order, labels) {
  let n = memo.n || 0;
  const buttons = labels.map((x, i) =>
    btn(
      x,
      () => {
        if (order[n] !== i) {
          memo.n = n = 0;
          buttons.forEach((b) => (b.disabled = false));
          return;
        }
        buttons[i].disabled = true;
        memo.n = ++n;
        if (n === order.length) done();
      },
      box,
    ),
  );
  for (const i of order.slice(0, n)) buttons[i].disabled = true;
}
const games = [
  [
    "左から右へ同じ記号をつなぐ（ドラッグ／タップ）",
    (box, done) => {
      let selected,
        count = memo.pairs?.length || 0;
      const colors = ["#6ae1ff", "#ffae71", "#a8ed88", "#e4abff"];
      function pin(i, left) {
        const b = btn(
          ["◆", "●", "▲", "■"][i],
          () => {
            if (left) {
              selected?.classList.remove("live");
              selected = b;
              b.classList.add("live");
            } else if (selected?.textContent === b.textContent) {
              (memo.pairs ??= []).push(i);
              selected.disabled = b.disabled = true;
              selected = null;
              if (++count === 4) done();
            }
          },
          box,
        );
        if (left) {
          b.onpointerdown = (e) => {
            b.setPointerCapture(e.pointerId);
            b.click();
          };
          b.onpointerup = (e) => {
            const end = document.elementFromPoint(e.clientX, e.clientY);
            if (
              end?.parentElement === box &&
              end !== b &&
              end.tagName === "BUTTON" &&
              end.textContent === b.textContent
            )
              end.click();
          };
        }
        b.disabled = !!memo.pairs?.includes(i);
        b.style.color = colors[i];
      }
      box.classList.add("pins");
      [2, 0, 3, 1].forEach((n, i) => {
        pin(i, true);
        pin(n, false);
      });
    },
  ],
  [
    "カードを右端まで 0.35〜1.6 秒でスライド",
    (box, done) => {
      const rail = node("div", "", box);
      rail.className = "rail";
      const card = btn("ID  ▸", null, rail);
      let start;
      card.onpointerdown = (e) => {
        card.setPointerCapture(e.pointerId);
        start = performance.now();
      };
      card.onpointermove = (e) => {
        if (card.hasPointerCapture(e.pointerId))
          card.style.left =
            Math.max(
              0,
              Math.min(
                rail.clientWidth - card.offsetWidth,
                e.clientX -
                  rail.getBoundingClientRect().left -
                  card.offsetWidth / 2,
              ),
            ) + "px";
      };
      card.onpointerup = () => {
        const t = performance.now() - start;
        if (
          card.offsetLeft >= rail.clientWidth - card.offsetWidth - 15 &&
          t >= 350 &&
          t <= 1600
        )
          done();
        else {
          card.style.left = 0;
          card.textContent = t < 350 ? "速い" : t > 1600 ? "遅い" : "再試行";
        }
      };
      card.onpointercancel = () => (card.style.left = 0);
    },
  ],
  ["出力を目標の ±3 以内に調整して固定", (b, d) => dial(b, d, 72, "出力 %")],
  [
    "異物をすべてタップして除去",
    (box, done) => {
      let n = 6 - (memo.clean?.length || 0);
      box.classList.add("mesh");
      for (let i = 0; i < 12; i++)
        if ([0, 2, 5, 7, 8, 11].includes(i)) {
          const b = btn(
            "✦",
            () => {
              (memo.clean ??= []).push(i);
              b.style.visibility = "hidden";
              if (!--n) done();
            },
            box,
          );
          if (memo.clean?.includes(i)) b.style.visibility = "hidden";
        } else node("span", "·", box);
    },
  ],
  [
    "経由点を 1 → 2 → 3 → 4 → 5 の順に選択",
    (b, d) => sequence(b, d, [1, 4, 0, 3, 2], [3, 1, 5, 4, 2]),
  ],
  [
    "受信後、船内サーバーに送信",
    (box, done) => {
      const bar = meter(box);
      let up = !!memo.up;
      const b = btn(
        up ? "↑ アップロード" : "↓ ダウンロード",
        () => {
          b.disabled = true;
          run(2600, bar, () => {
            if (up) return done();
            memo.up = up = true;
            b.disabled = false;
            b.textContent = "↑ アップロード";
            memo.percent = bar.value = 0;
            box.redraw?.();
          });
        },
        box,
      );
    },
  ],
  [
    "満タンまでボタンを長押し",
    (box, done) => {
      const bar = meter(box),
        b = btn("給油を開始", null, box);
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        run(3600, bar, done);
      };
      b.onlostpointercapture = () => {
        clearInterval(timer);
      };
    },
  ],
  [
    "分析後、色の違う試料を選択",
    (box, done) => {
      const bar = meter(box),
        b = btn(
          "分析開始",
          () => {
            b.disabled = true;
            run(5500, bar, () => {
              b.remove();
              bar.remove();
              const odd = (memo.odd ??= Math.floor(Math.random() * 5));
              box.redraw?.();
              for (let i = 0; i < 5; i++) {
                const v = btn(
                  i === odd ? "◆" : "●",
                  () => (i === odd ? done() : (v.disabled = true)),
                  box,
                );
                v.style.color = i === odd ? "#ff935e" : "#61deff";
              }
            });
          },
          box,
        );
      if (memo.odd !== undefined) b.click();
    },
  ],
];
const fixes = [
  [
    "すべての回路を ON にする",
    (box, done) => {
      let n = 4;
      for (let i = 1; i <= 4; i++) {
        const b = btn(
          i + " OFF",
          () => {
            b.textContent = i + " ON";
            b.disabled = true;
            if (!--n) done();
          },
          box,
        );
      }
    },
  ],
  ["周波数を ±3 以内に合わせて固定", (b, d) => dial(b, d, 86, "同期")],
  [
    "認証番号  4 → 1 → 3 → 2",
    (b, d) => sequence(b, d, [3, 0, 2, 1], [1, 2, 3, 4]),
  ],
  [
    "冷却弁を B → C → A の順に開く",
    (b, d) => sequence(b, d, [1, 2, 0], ["A", "B", "C"]),
  ],
  [
    "遠隔解錠　左 → 中央 → 右",
    (b, d) => sequence(b, d, [0, 1, 2], ["左", "中央", "右"]),
  ],
];
export function menuPanel(s, player, send, notice, lab = false) {
  const room = maps[s.mapId].roomAt(player.x, player.y);
  const demo = !s.phase,
    bad = !!s.job && !s.power?.canTask,
    map = s.mapId;
  const list = demo
    ? jobs.map((_, i) => i)
    : s.order.filter((i) => !s.tasks.includes(i));
  function start(id, repair = false) {
    sound(repair && demo ? "fault" : "task");
    memo = repair ? {} : (records[id] ??= {});
    const stamp = repair ? s.fault?.stamp : undefined,
      cmd = { id, repair, stamp };
    token = {
      ...cmd,
      out: s.out,
      pause: () => {
        if (!demo) send({ t: "pause" });
      },
    };
    const [hint, play] = (repair ? fixes : games)[id];
    const box = screen(
      (repair ? "復旧　" : "") + (repair ? faults : jobs)[id][0],
      hint,
    );
    panel.dataset.panel = (repair ? "repair-" : "task-") + id;
    const image = window.art?.["assets/tasks/" + panel.dataset.panel + ".webp"];
    if (image) {
      const img = document.createElement("img");
      img.className = "artwork";
      img.src = image;
      box.before(img);
    }
    if (!demo) send({ ...cmd, t: "begin" });
    const began = performance.now();
    const since = () => performance.now() - began;
    const stop = token.pause;
    token.pause = () => {
      memo.elapsed = (memo.elapsed || 0) + since();
      stop();
    };
    const complete = () => {
      memo.done = true;
      box.replaceChildren();
      node("strong", "照合中…", box);
      const current = token;
      setTimeout(
        () => {
          if (!current || current !== token) return;
          token.pause = null;
          if (!repair) delete records[id];
          dismiss();
          if (!demo) send({ ...cmd, t: "finish" });
          notice(demo ? "操作完了" : "照合を送信", repair ? undefined : id);
        },
        Math.max(
          0,
          (repair ? 250 : jobs[id][3]) + 250 - since() - (memo.elapsed || 0),
        ),
      );
    };
    if (memo.done) complete();
    else {
      play(box, complete);
      install(box, panel.dataset.panel, memo);
    }
  }
  if (lab || (bad && !s.fault)) {
    token = { out: s.out };
    function chart() {
      const board = screen(
        "妨害マップ",
        "赤は設備、緑は個別扉。対象を選んで確定してください",
      );
      faultMap(
        board,
        maps[map],
        s,
        (id, door) => {
          if (demo) return start(id, true);
          dismiss();
          send({ t: "fault", id, door });
        },
        demo,
      );
    }
    if (!demo) {
      chart();
      return true;
    }
    const box = screen(
      demo ? "設備テスト" : "妨害選択",
      demo
        ? "全タスクと復旧操作を試せます"
        : s.cd
          ? "再使用まで " + s.cd + " 秒"
          : "対象を選ぶと直ちに発動します",
    );
    if (demo) jobs.forEach(([title], i) => btn(title, () => start(i), box));
    for (const i of available[map]) {
      const b = btn(
        (demo ? "復旧　" : "") +
          faults[i][0] +
          "　" +
          (s.options["time" + i] + (!demo && faults[i][2] ? s.grace : 0)) +
          "秒",
        () => {
          if (demo) return start(i, true);
          dismiss();
          send({ t: "fault", id: i });
        },
        box,
      );
      b.disabled = !demo && (s.cd > 0 || !s.options["enable" + i] || s.out);
    }
    btn("妨害マップ", chart, box);
    return true;
  }
  if (
    s.fault &&
    !s.fault.helped &&
    !bad &&
    (s.job !== "madmate" || s.options.madRepair) &&
    !s.out &&
    (s.fault.id === 4 || station(faults[s.fault.id][1], map) === room)
  ) {
    start(s.fault.id, true);
    return true;
  }
  const here = list.filter((i) => inReach(maps[map], player, i));
  if (!here.length) return false;
  if (here.length === 1) start(here[0]);
  else {
    token = { out: s.out };
    const box = screen(room, "設備を選択");
    here.forEach((i) => btn(jobs[i][0], () => start(i), box));
  }
  return true;
}

// Local checkpoint for the current client. Never attach it to another player's view.
export function stepText(i) {
  const m = records[i];
  if (!m) return "";
  const pc = Math.max(0, Math.min(100, Math.floor(m.percent || 0))) + "%";
  return [
    (m.pairs || []).length + "/4",
    "",
    m.value == null ? "" : m.value + "%",
    (m.clean || []).length + "/6",
    (m.n || 0) + "/5",
    (m.up ? "2/2" : "1/2") + " " + pc,
    pc,
    m.odd != null ? "2/2" : "1/2 " + pc,
  ][i];
}
