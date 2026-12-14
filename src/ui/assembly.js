import { lookup } from "../roles/registry.js";
import { colors } from "../core/room.js";
export function assembly(send, exit) {
  const panel = document.createElement("dialog");
  panel.id = "assembly";
  panel.oncancel = (e) => e.preventDefault();
  panel.innerHTML =
    '<header><h2></h2><span></span><button id="depart">退出</button></header><div class="split"><div id="ballots"></div><div id="talk"><div id="history"></div><form id="message"><input maxlength="80" placeholder="会議で発言" autocomplete="off"><button>送信</button></form></div></div><div id="outcome"></div>';
  document.body.append(panel);
  const $ = (s) => panel.querySelector(s);
  let turn, signature, oldChat;
  $("#depart").onclick = exit;
  $("#message").onsubmit = (e) => {
    e.preventDefault();
    let a = $("input");
    if (a.value.trim()) {
      send({ t: "chat", turn, text: a.value });
      a.value = "";
    }
  };
  function close() {
    panel.close();
    signature = oldChat = turn = undefined;
    $("input").value = "";
  }
  function update(s, id) {
    const a = s.meeting,
      end = s.result;
    if (!a && !end) {
      if (panel.open) close();
      return;
    }
    if (!panel.open) panel.showModal();
    const label = (i) =>
      i === -1
        ? "スキップ"
        : (s.list.find((p) => p.id === i)?.name || "退出") + " #" + i;
    $("h2").textContent = end
      ? ({ impostor: "インポスター", crew: "クルー" }[end.winner] ||
          "特殊役職") + " 勝利"
      : a.reason;
    $("header span").textContent = end
      ? end.reason
      : (a.discuss ? "議論 " : "投票 ") +
        a.seconds +
        " 秒　" +
        (s.out ? "観戦中" : a.voted.includes(id) ? "投票済み" : "投票先を選択");
    $(".split").hidden = !!end;
    $("#outcome").hidden = !end;
    if (a) {
      turn = s.turn;
      const key = JSON.stringify(a.chat);
      if (key !== oldChat) {
        let box = $("#history");
        box.replaceChildren(
          ...a.chat.map(([name, i, str]) => {
            let row = document.createElement("div");
            row.textContent = name + " #" + i + "　" + str;
            return row;
          }),
        );
        box.scrollTop = box.scrollHeight;
        oldChat = key;
      }
      $("#message").hidden = s.out;
    }
    const key = JSON.stringify([
      s.turn,
      s.list.map((p) => p.id),
      a?.voted,
      a?.discuss,
      end,
    ]);
    if (signature === key) return;
    signature = key;
    if (end) {
      const box = $("#outcome");
      box.replaceChildren();
      if (s.summary) {
        box.append(s.summary.msg);
        if (s.summary.ballots) {
          const info = document.createElement("details"),
            title = document.createElement("summary");
          title.textContent = "投票先";
          info.append(title);
          for (const [v, d] of s.summary.ballots) {
            const line = document.createElement("div");
            line.textContent = label(v) + " → " + label(d);
            info.append(line);
          }
          box.append(info);
        }
      }
      for (const [i, job] of end.cast) {
        const row = document.createElement("p");
        row.textContent =
          label(i) +
          "　" +
          lookup(job)?.name +
          (end.winners.includes(i) ? "　★" : "");
        box.append(row);
      }
      if (id === 0) {
        let b = document.createElement("button");
        b.id = "return";
        b.textContent = "全員でロビーに戻る";
        b.onclick = () => send({ t: "return" });
        box.append(b);
      } else box.append("ホストのロビー復帰を待っています");
      return;
    }
    $("#ballots").replaceChildren(
      ...[...s.list, { id: -1 }].map((p) => {
        const b = document.createElement("button");
        b.dataset.id = p.id;
        b.textContent =
          label(p.id) +
          (p.out ? "　観戦" : a.voted.includes(p.id) ? "　✓" : "");
        if (p.id >= 0) b.style.borderLeft = "9px solid " + colors[p.color];
        b.disabled = a.discuss || !!p.out || s.out || a.voted.includes(id);
        b.onclick = () => send({ t: "vote", turn, id: p.id });
        return b;
      }),
    );
  }
  return { update, close };
}
