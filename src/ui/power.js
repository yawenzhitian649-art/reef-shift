import { badge } from "./icons.js";
import { listRoles, lookup } from "../roles/registry.js";
import { maps } from "../maps/approved.js";
export function powers(hud, send, reset) {
  const panel = document.createElement("dialog");
  panel.id = "powerPanel";
  const action = document.createElement("button"),
    meeting = document.createElement("button");
  action.id = "power";
  meeting.id = "meetingPower";
  action.hidden = meeting.hidden = true;
  hud.append(action);
  document
    .querySelector("#assembly .bar")
    .insertBefore(meeting, document.querySelector("#privacy"));
  document.body.append(panel);
  let s, me;
  function open() {
    reset();
    const role = lookup(s.power.copy || s.job),
      mode = role.mode,
      cmd = { t: "power", turn: s.turn };
    const title = document.createElement("h2"),
      description = document.createElement("p");
    badge(title, role);
    title.textContent = role.skill;
    description.textContent = role.description;
    panel.replaceChildren(title, description);
    const choose = (key, label, rows) => {
      const wrap = document.createElement("label"),
        select = document.createElement("select");
      wrap.textContent = label;
      select.id = "power-" + key;
      for (const [id, name] of rows) select.add(new Option(name, id));
      select.onchange = () =>
        (cmd[key] = key === "guess" ? select.value : +select.value);
      select.onchange();
      wrap.append(select);
      panel.append(wrap);
    };
    const choices = s.list
      .filter(
        (p) =>
          p.id !== me && !p.offline && !p.out && (mode !== "near" || !p.hidden),
      )
      .map((p) => [p.id, p.name + " #" + p.id]);
    if (
      ["meeting", "near", "remote", "guess", "swap"].includes(mode) &&
      !s.power.saved
    ) {
      if (!choices.length) {
        description.textContent = "対象がいません";
        return closeOnly();
      }
      choose("target", "対象", choices);
    }
    if (mode === "guess")
      choose(
        "guess",
        "予想する役職",
        listRoles().map((r) => [r.id, r.name]),
      );
    if (mode === "swap") choose("second", "交換相手", choices);
    if (mode === "room")
      choose(
        "room",
        "対象の部屋",
        maps[s.mapId].rooms.map((r, i) => [i, r[4]]),
      );
    if (mode === "door")
      choose(
        "door",
        "設備",
        ["扉 A", "扉 B", "扉 C", "扉 D", "停電"].map((x, i) => [i, x]),
      );
    const ok = document.createElement("button");
    ok.textContent = "発動";
    ok.id = "powerOK";
    ok.onclick = () => {
      if (mode === "swap" && cmd.target === cmd.second) {
        description.textContent = "別の2人を選択してください";
        return;
      }
      panel.close();
      send(cmd);
    };
    panel.append(ok);
    function closeOnly() {
      const b = document.createElement("button");
      b.textContent = "閉じる";
      b.onclick = () => panel.close();
      panel.append(b);
      panel.showModal();
    }
    closeOnly();
  }
  action.onclick = meeting.onclick = open;
  function update(next, id) {
    if (
      s?.job !== next?.job ||
      s?.phase !== next?.phase ||
      s?.out !== next?.out ||
      s?.power?.copy !== next?.power?.copy ||
      next?.stage
    )
      panel.close();
    s = next;
    me = id;
    action.hidden = meeting.hidden = true;
    if (!s?.power || s.stage || s.result) return;
    const role = lookup(s.job),
      p = s.power,
      mode = role.mode;
    if (
      !mode ||
      ["passive", "vent"].includes(mode) ||
      !!s.out !== (s.job === "angel")
    )
      return;
    const isMeet = ["meeting", "swap", "guess"].includes(mode);
    if (isMeet !== !!s.meeting) return;
    const b = isMeet ? meeting : action,
      r = s.rules[listRoles().indexOf(role)];
    b.hidden = false;
    badge(b, lookup(p.copy || s.job));
    b.disabled = p.disabled || (isMeet && (!r[9] || p.meeting >= r[12]));
    b.textContent =
      "" +
      " " +
      (p.ready
        ? p.ready + "秒"
        : p.saved
          ? s.job === "morph"
            ? "変身"
            : "帰還"
          : p.copy
            ? lookup(p.copy).skill
            : role.skill) +
      (r[4] ? " " + Math.max(0, r[4] - p.uses) : "");
  }
  return { update, close: () => panel.close(), busy: () => panel.open };
}
