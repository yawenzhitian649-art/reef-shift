import { badge } from "./icons.js";
import { limits, thirdSlots } from "../roles/rules.js";
import { schema } from "../core/options.js";
import { factions, listRoles } from "../roles/registry.js";
const $ = (s) => document.querySelector(s);
export function settings(send) {
  const box = $("aside dialog"),
    tabs = $("#settingTabs");
  const options = {},
    roles = listRoles();
  function input(parent, key, label, defaultValue, min, max, step) {
    const row = document.createElement("label"),
      el = document.createElement("input");
    row.textContent = label;
    el.id = key;
    if (typeof defaultValue === "boolean") {
      el.type = "checkbox";
      el.checked = defaultValue;
    } else {
      el.type = "number";
      el.inputMode = step < 1 ? "decimal" : "numeric";
      el.min = min;
      el.max = max;
      el.step = step;
      el.required = true;
    }
    row.append(el);
    parent.append(row);
    el.onchange = () => {
      if (!el.reportValidity()) return;
      if (key.startsWith("rule"))
        send({ t: "rules", rules: fields.map((group) => group.map(value)) });
      else
        send({
          t: "options",
          options: Object.fromEntries(
            Object.entries(options).map(([k, v]) => [
              k,
              v.type === "checkbox" ? v.checked : value(v),
            ]),
          ),
        });
    };
    return el;
  }
  const value = (e) => (e.type === "checkbox" ? Number(e.checked) : +e.value);
  const sections = {};
  for (const [team, label] of Object.entries(factions)) {
    const section = document.createElement("section");
    section.id = "group-" + team;
    const h = document.createElement("h3");
    h.textContent = label;
    section.append(h);
    $("#book").append(section);
    sections[team] = section;
  }
  const jump = document.createElement("select");
  jump.id = "roleJump";
  jump.setAttribute("aria-label", "役職へ移動");
  jump.add(new Option("役職を探す…", ""));
  for (const [k, label] of Object.entries(factions)) {
    jump.add(new Option("● " + label, "group-" + k));
    for (const r of roles.filter((x) => x.team === k))
      jump.add(new Option(r.icon + " " + r.name, "entry-" + r.id));
  }
  jump.onchange = () => {
    if (jump.value)
      box.scrollTop +=
        $("#" + jump.value).getBoundingClientRect().top -
        $("#settingTabs").getBoundingClientRect().bottom -
        35;
  };
  $("#book").prepend(jump);
  const mad = document.createElement("fieldset");
  mad.innerHTML = "<legend>マッドメイトの権限</legend>";
  sections.impostor.append(mad);
  const groupSettings = document.createElement("fieldset");
  groupSettings.innerHTML =
    '<legend>第三陣営の配役と勧誘</legend><small class="roleInfo" id="thirdSummary"></small>';
  sections.third.append(groupSettings);
  for (const [k, a] of Object.entries(schema))
    options[k] = input(
      /^(third|recruit)/.test(k)
        ? groupSettings
        : k.startsWith("mad")
          ? mad
          : $("#options"),
      k,
      ...a,
    );
  const fields = roles.map((r, i) => {
    const group = document.createElement("fieldset");
    const title = document.createElement("legend");
    badge(title, r);
    title.textContent = r.name + "　" + r.id;
    group.id = "entry-" + r.id;
    group.append(title);
    const info = document.createElement("small");
    info.className = "roleInfo";
    info.textContent = [
      factions[r.team] || r.team,
      r.origin,
      "推奨 " + r.recommended.join("～") + "人",
      r.skill || r.ability || "常時",
      "配役枠 " + (factions[r.slot] || "転向のみ"),
      "人数判定 " +
        (factions[r.countAs] || (r.countAs === "pack" ? "一味" : "独立")),
    ].join("　／　");
    group.append(info);
    const desc = document.createElement("small");
    desc.className = "details11";
    desc.textContent = r.description + "　勝利条件：" + r.condition;
    group.append(desc);
    sections[r.team].append(group);
    const labels = [
      "出現率 %",
      "人数",
      "再使用 秒",
      "範囲",
      "使用回数（0＝無制限）",
      "持続 秒",
      "採用",
      r.id === "mayor" ? "票数" : r.id === "recorder" ? "履歴件数" : "達成回数",
      "対象 0全員 1異陣営 2クルー 3インポスター",
      "会議能力を許可",
      "誤認時に自身が脱落",
      "達成時に試合終了",
      "1会議の上限",
    ];
    if (r.id === "impostor")
      labels.splice(
        1,
        3,
        "インポスター人数",
        "キルクールダウン 秒",
        "キル距離",
      );
    if (r.id === "crew") group.append("他の役職に配役されなかった乗員");
    return labels.map((l, j) => {
      const a = input(
        group,
        "rule-" + r.id + "-" + j,
        l,
        [6, 9, 10, 11].includes(j) ? true : 0,
        [7, 12].includes(j) && (j === 12 || r.goal) ? 1 : 0,
        limits[j],
        [2, 5].includes(j) ? 0.5 : 1,
      );
      const meeting = ["guess", "meeting", "swap"].includes(r.mode);
      const passive = r.mode === "passive" || r.id === "madmate";
      const visible = [
        r.optional,
        r.id !== "crew",
        !passive,
        !!r.settings.range,
        !passive,
        !!r.duration,
        r.optional,
        !!r.goal,
        ["guess", "meeting", "near", "remote", "swap"].includes(r.mode) ||
          r.id === "jackal",
        meeting,
        ["niceGuess", "evilGuess", "sheriff", "gambler"].includes(r.id),
        r.team === "third" && !["opportunist", "amnesiac"].includes(r.id),
        meeting,
      ];
      if (!visible[j] || r.id === "crew" || (r.id === "sidekick" && j !== 11))
        a.parentElement.hidden = true;
      if (r.id === "impostor" && [1, 3].includes(j)) a.min = 1;
      if (j === 6 && r.optional)
        group.insertBefore(a.parentElement, group.querySelector("label"));
      return a;
    });
  });
  for (const tab of tabs.children)
    tab.onclick = () => {
      for (const t of tabs.children) {
        t.setAttribute("aria-pressed", String(t === tab));
        $("#" + t.dataset.page).hidden = t !== tab;
      }
      box.scrollTop = 0;
    };
  tabs.firstElementChild.click();
  return (s, locked) => {
    $("#scope").textContent = locked ? "閲覧のみ" : "ホスト設定";
    for (const [k, el] of Object.entries(options)) {
      el.disabled = locked;
      if (el.type === "checkbox") el.checked = s.options[k];
      else if (locked || document.activeElement !== el) el.value = s.options[k];
    }
    options.thirdCount.disabled = locked || s.options.thirdAuto;
    options.recruitLimit.disabled = locked || !s.options.recruit;
    $("#thirdSummary").textContent =
      "参加 " +
      s.list.length +
      "人　初期上限 " +
      thirdSlots(s.list.length, s.options) +
      "人（自動は6人ごとに1枠）　勧誘は別枠。新役職は採用を選んで出現率を設定してください。";
    fields.forEach((row, i) =>
      row.forEach((el, j) => {
        if (el.type === "checkbox") el.checked = !!s.rules[i][j];
        else if (locked || document.activeElement !== el)
          el.value = s.rules[i][j];
        el.disabled =
          locked ||
          roles[i].id === "crew" ||
          (roles[i].optional &&
            roles[i].id !== "sidekick" &&
            j !== 6 &&
            !s.rules[i][6]);
      }),
    );
  };
}
