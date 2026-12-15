import { lookup } from "../roles/registry.js";
import { colors } from "../core/room.js";
import { actor, loaded } from "./art.js";

function el(tag, cls, text) {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function portrait(p) {
  const canvas = el("canvas", "portrait");
  canvas.width = 144;
  canvas.height = 156;
  if (p)
    loaded.then(() => {
      const c = canvas.getContext("2d");
      c.translate(72, 144);
      c.scale(1.48, 1.48);
      actor(c, { x: 0, y: 0, color: p.color, face: 1 }, colors[p.color]);
    });
  return canvas;
}
function nameplate(p) {
  const n = el("span", "nameplate", p.name);
  n.title = p.name;
  return n;
}
const clock = (t) => Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
const teamLabel = (t) =>
  ({ crew: "クルー", impostor: "インポスター" })[t] || "第三陣営";
export function assembly(send, exit) {
  const panel = el("dialog", "");
  panel.id = "assembly";
  panel.innerHTML = `<div class="bridge">
 <div class="meetHead"><div class="insignia" aria-hidden="true">✦</div><div class="meetTitle"><small></small><h2></h2></div>
 <div class="clocks"><span id="discussClock"></span><span id="voteClock"></span></div><button id="depart">退出</button></div>
 <div class="bar"><button id="voteTab">投票</button><button id="chatTab">チャット</button><span id="privacy"></span><b id="counter"></b></div>
 <div id="votePanel"><div id="ballots"></div>
 <div class="decision"><button id="skip">スキップ</button><strong id="picked"></strong><button id="undo">取消</button><button id="confirmVote">投票を確定</button></div></div>
 <div id="talk"><div id="history"></div><form id="message"><input maxlength="80" placeholder="会議で発言" aria-label="発言" autocomplete="off"><button>送信</button></form></div>
 </div><div class="cinema"></div>`;
  panel.oncancel = (e) => e.preventDefault();
  document.body.append(panel);
  const $ = (q) => panel.querySelector(q),
    show = $(".cinema");
  let turn, signature, selection, s, me, tab, read, chatKey, scene;
  const who = (i) =>
    s.roster?.find((p) => p.id === i) || s.list.find((p) => p.id === i);
  const label = (i) => (i === -1 ? "スキップ" : who(i)?.name || "切断");
  const active = () =>
    s.meeting && !s.meeting.discuss && !s.out && !s.meeting.voted.includes(me);
  function toggle(t) {
    tab = t;
    $("#votePanel").hidden = t !== "vote";
    $("#talk").hidden = t !== "chat";
    for (let k of ["vote", "chat"])
      $("#" + k + "Tab").setAttribute("aria-pressed", String(t === k));
    if (t === "chat") {
      $("#history").scrollTop = $("#history").scrollHeight;
      read = s.meeting.chat.length;
    } else $("#message input").blur();
  }
  function choose(i) {
    selection = i;
    for (const b of panel.querySelectorAll("#ballots button,#skip"))
      b.setAttribute("aria-pressed", String(Number(b.dataset.id) === i));
    $("#confirmVote").disabled = $("#undo").disabled = i === null || !active();
    $("#skip").disabled = !active();
    $("#picked").textContent = s.out
      ? "観戦中"
      : s.meeting.voted.includes(me)
        ? "投票済み"
        : s.meeting.discuss
          ? "議論中 ・ 投票開始までお待ちください"
          : i === null
            ? "投票先を選択"
            : "選択中　" + label(i);
  }
  $("#depart").onclick = exit;
  $("#voteTab").onclick = () => toggle("vote");
  $("#chatTab").onclick = () => toggle("chat");
  $("#skip").dataset.id = -1;
  $("#skip").onclick = () => choose(-1);
  $("#undo").onclick = () => choose(null);
  $("#confirmVote").onclick = () => {
    if (active() && selection !== null) {
      send({ t: "vote", turn, id: selection });
      $("#confirmVote").disabled = true;
    }
  };
  $("#message").onsubmit = (e) => {
    e.preventDefault();
    const input = $("#message input");
    if (!s.out && input.value.trim()) {
      send({ t: "chat", turn, text: input.value });
      input.value = "";
    }
  };
  function close() {
    panel.close();
    show.replaceChildren();
    signature = turn = scene = chatKey = undefined;
    selection = null;
    $("#message input").value = "";
  }
  function meeting() {
    const a = s.meeting;
    if (turn !== s.turn) {
      turn = s.turn;
      selection = null;
      signature = chatKey = null;
      read = 0;
      $("#message input").value = "";
      toggle("vote");
    }
    $(".meetTitle small").textContent =
      "ORBIT   /   船内会議   " + String(turn).padStart(2, "0");
    $(".meetTitle h2").textContent = a.reason;
    $("#discussClock").textContent = "議論 " + clock(a.discuss ? a.seconds : 0);
    $("#voteClock").textContent =
      "投票 " + clock(a.discuss ? s.options.vote : a.seconds);
    $("#discussClock").classList.toggle("lit", a.discuss);
    $("#voteClock").classList.toggle("lit", !a.discuss);
    $("#privacy").textContent = s.options.anonymous
      ? "匿名投票"
      : "結果で投票先を公開";
    if (s.power?.notes.length)
      $("#privacy").textContent = s.power.notes.join(" ");
    $("#counter").textContent =
      "投票済み　" +
      a.voted.length +
      " / " +
      s.list.filter((p) => !p.out).length;
    const changes = JSON.stringify(a.chat);
    if (chatKey !== changes) {
      const log = $("#history");
      log.replaceChildren();
      if (!a.chat.length)
        log.append(el("div", "empty", "まだ発言はありません"));
      for (const [name, id, text] of a.chat) {
        const row = el("div", "bubble" + (id === me ? " mine" : ""));
        const content = el("div", "words");
        content.append(el("b", "", name + "  #" + id), el("div", "", text));
        row.append(portrait(who(id)), content);
        log.append(row);
      }
      if (tab === "chat") log.scrollTop = log.scrollHeight;
      else if (chatKey && read === 18) read = 17;
      chatKey = changes;
    }
    if (tab === "chat") read = a.chat.length;
    $("#chatTab").textContent =
      "チャット" + (read < a.chat.length ? "  ●" : "");
    $("#message").hidden = s.out;
    const key = JSON.stringify([
      s.turn,
      a.discuss,
      a.voted,
      s.out,
      s.list.map((p) => [p.id, p.out, p.offline]),
    ]);
    if (signature === key) return;
    signature = key;
    if (
      !active() ||
      (selection !== -1 && !s.list.some((p) => p.id === selection && !p.out))
    )
      selection = null;
    const board = $("#ballots");
    board.style.setProperty("--columns", s.roster.length > 8 ? 3 : 2);
    board.style.setProperty(
      "--rows",
      Math.max(2, Math.ceil(s.roster.length / (s.roster.length > 8 ? 3 : 2))),
    );
    board.replaceChildren(
      ...s.roster.map((p) => {
        const dead = s.list.find((q) => q.id === p.id)?.out;
        const voted = a.voted.includes(p.id);
        const kind = p.disconnected
          ? "gone"
          : dead
            ? "lost"
            : voted
              ? "voted"
              : "ready";
        const b = el("button", "crewCard " + kind);
        b.dataset.id = p.id;
        b.disabled = !active() || dead || p.disconnected;
        b.style.setProperty("--suit", colors[p.color]);
        const text = el("div", "identity");
        const badge = el(
          "span",
          "stateTag",
          p.disconnected
            ? s.list.some((q) => q.id === p.id)
              ? "復帰待ち"
              : "切断"
            : dead
              ? "脱落"
              : voted
                ? "✓ 投票済み"
                : "生存",
        );
        text.append(nameplate(p), badge);
        b.append(
          portrait(p),
          text,
          el("span", "serial", "#" + p.id + (p.id === me ? " 自分" : "")),
          el(
            "span",
            "selectLamp",
            kind === "gone" ? "−" : kind === "lost" ? "×" : "",
          ),
        );
        b.onclick = () => choose(p.id);
        return b;
      }),
    );
    choose(selection);
  }
  function stage(kind) {
    show.replaceChildren();
    show.dataset.kind = kind;
    const bg = el("div", "stars");
    for (let i = 1; i < 70; i++) {
      const pt = el("i", "");
      pt.style.cssText =
        "left:" +
        ((i * 73) % 101) +
        "%;top:" +
        ((i * i * 17) % 101) +
        "%;animation-delay:-" +
        (i % 11) / 4 +
        "s";
      bg.append(pt);
    }
    show.append(bg);
    const body = el("div", "billboard");
    const mine = who(me);
    const title = (tag, h, sub) =>
      body.append(
        el("small", "kicker", tag),
        el("h2", "headline", h),
        el("div", "subtitle", sub),
      );
    if (kind === "launch") {
      show.append(el("div", "hatch left"), el("div", "hatch right"));
      title(
        "ORBIT   /   " + s.list.length + " 乗員",
        "出航",
        "航行システム起動",
      );
    } else if (kind === "role") {
      const job = lookup(s.job);
      show.classList.toggle("hostile", job.team === "impostor");
      body.append(portrait(mine));
      title(
        "所属  /  " + teamLabel(job.team),
        job.icon + " " + job.name,
        job.description,
      );
    } else if (kind === "report" || kind === "emergency") {
      const emergency = kind === "emergency";
      const beacon = el("div", "beacon");
      beacon.append(el("b", "", "!"));
      body.append(beacon);
      title(
        emergency ? "BRIDGE   /   CALL" : "CREW   /   ALERT",
        emergency ? "緊急会議" : "通報",
        label(s.meeting.caller) +
          (emergency ? " が招集しました" : " が脱落者を発見しました"),
      );
    } else if (kind === "tally") {
      const a = s.summary;
      title(
        s.options.anonymous ? "匿名投票" : "投票先公開",
        "投票結果",
        a.expelled === null ? a.msg : "最多得票　" + label(a.expelled),
      );
      const count = el("div", "countGrid");
      for (const [id, n] of a.scores) {
        if (a.ballots && n === 0 && a.ballots.length) continue;
        const row = el("div", "countRow");
        if (id === a.expelled) row.classList.add("topVote");
        const tickets = el("div", "tickets");
        if (a.ballots) {
          const voters = a.ballots
            .filter((x) => x[1] === id)
            .map(([i]) => label(i));
          if (voters.length > 3) row.classList.add("wideVote");
          tickets.textContent = voters.join("、");
          tickets.title = tickets.textContent;
        } else tickets.textContent = "●".repeat(n);
        row.append(
          el("b", "", label(id)),
          el("strong", "", n + " 票"),
          tickets,
        );
        count.append(row);
      }
      body.append(count);
    } else if (kind === "eject") {
      show.append(el("div", "planet"));
      const flyer = el("div", "drift");
      flyer.append(portrait(who(s.summary.expelled)));
      show.append(flyer);
      title("AIRLOCK   /   01", "追放", s.summary.msg);
    } else {
      const result = s.result,
        won = result.winners.includes(me);
      const champion = result.cast.filter(([id]) =>
        result.winners.includes(id),
      );
      const lineup = el("div", "lineup");
      for (const [i] of champion) lineup.append(portrait(who(i)));
      body.append(lineup);
      title(
        result.winner === "third"
          ? "第三陣営"
          : teamLabel(result.winner) + " 陣営",
        won ? "勝利" : "敗北",
        result.reason,
      );
      const list = el("div", "cast");
      for (const [i, job] of result.cast) {
        const cell = el("div", "castEntry");
        cell.append(
          portrait(who(i)),
          el("span", "", label(i)),
          el("b", "", lookup(job).name),
        );
        list.append(cell);
      }
      body.append(list);
      const controls = el("div", "endControls");
      if (me === 0) {
        const b = el("button", "", "全員でロビーに戻る");
        b.id = "return";
        b.onclick = () => send({ t: "return" });
        controls.append(b);
      } else
        controls.append(el("span", "", "ホストのロビー復帰を待っています"));
      const leave = el("button", "", "退出");
      leave.onclick = exit;
      controls.append(leave);
      body.append(controls);
      if (s.summary?.ballots) {
        const log = el("details", "voteLog");
        log.append(el("summary", "", "公開投票の明細"));
        for (const [i, j] of s.summary.ballots)
          log.append(el("div", "", label(i) + " #" + i + " → " + label(j)));
        body.append(log);
      }
    }
    show.append(body);
  }
  function update(next, id) {
    s = next;
    me = id;
    const kind =
      s.stage ||
      (s.result ? (s.result.winners.includes(id) ? "win" : "loss") : null);
    if (!kind && !s.meeting) {
      if (panel.open) close();
      return;
    }
    if (!panel.open) panel.showModal();
    $(".bridge").hidden = !!kind;
    show.hidden = !kind;
    if (kind) {
      if (scene !== kind) {
        show.classList.remove("hostile");
        stage(kind);
        scene = kind;
      }
    } else {
      scene = null;
      meeting();
    }
  }
  return { update, close };
}
