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
  for (const [k, a] of Object.entries(schema))
    options[k] = input($("#options"), k, ...a);
  const fields = roles.map((r, i) => {
    const group = document.createElement("fieldset");
    const title = document.createElement("legend");
    title.textContent = r.name + "　／　" + r.description;
    group.append(title);
    const info = document.createElement("small");
    info.className = "roleInfo";
    info.textContent = [
      factions[r.team] || r.team,
      r.origin,
      "推奨 " + r.recommended.join("～") + "人",
      r.ability || "常時",
    ].join("　／　");
    group.append(info);
    $("#book").append(group);
    const labels = [
      "出現率 %",
      "人数",
      "再使用 秒",
      "範囲",
      "使用回数（0＝無制限）",
      "持続 秒",
      "採用",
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
        j === 6 ? true : 0,
        0,
        [100, 15, 90, 600, 99, 120, 1][j],
        [1, 1, 0.5, 1, 1, 0.5, 1][j],
      );
      if (r.id === "crew" || (!r.optional && [0, 5, 6].includes(j)))
        a.parentElement.hidden = true;
      if (r.id === "impostor" && [1, 3].includes(j)) {
        a.min = 1;
        if (j === 1) a.max = 3;
      }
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
    fields.forEach((row, i) =>
      row.forEach((el, j) => {
        if (j === 6) el.checked = !!s.rules[i][j];
        else if (locked || document.activeElement !== el)
          el.value = s.rules[i][j];
        el.disabled =
          locked ||
          roles[i].id === "crew" ||
          (roles[i].optional && j !== 6 && !s.rules[i][6]);
      }),
    );
  };
}
