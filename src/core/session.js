import { Room, version, validState } from "./room.js";
import { transport } from "../network/transport.js?v=021";
import { makeCode } from "../network/local.js";
export function session({ mode, code, name, limit, mapId }, ui) {
  const host = mode !== "join",
    solo = mode === "solo";
  const room = host ? new Room(limit, name) : null;
  if (room) {
    room.mapId = mapId ?? 0;
    room.solo = solo;
    if (solo) room.command(0, { t: "start" });
  }
  let me = host ? 0 : null,
    net,
    seq = 0,
    active = false,
    closed = false,
    interval,
    deadline,
    last = performance.now();
  const pending = new Map();
  function close() {
    closed = true;
    clearTimeout(deadline);
    clearInterval(interval);
    pending.forEach(clearTimeout);
    pending.clear();
    net?.close();
  }
  function fail(reason) {
    if (!closed) {
      close();
      ui.fail(reason);
    }
  }
  function command(m) {
    if (!active || closed) return;
    if (host) room.command(0, m, performance.now());
    else net.send(0, m);
  }
  function publish() {
    const state = room.snapshot();
    for (const id of room.members.keys())
      if (id)
        net.send(id, {
          t: "state",
          state: { ...state, job: room.members.get(id).job || "crew" },
        });
    ui.state({ ...state, job: room.members.get(0).job || "crew" }, me);
  }
  function ready(key) {
    clearTimeout(deadline);
    active = true;
    ui.enter(key, host, solo);
    if (host) publish();
    last = performance.now();
    let tick = 0;
    interval = setInterval(() => {
      const now = performance.now(),
        [x, y] = ui.read();
      command({ t: "move", x, y, seq: ++seq });
      if (host) {
        room.tick(now, (now - last) / 1000);
        last = now;
        if (++tick % 2 === 0) publish();
        else
          ui.state(
            { ...room.snapshot(), job: room.members.get(0).job || "crew" },
            me,
          );
      }
    }, 50);
  }
  function open(id) {
    if (!host) net.send(0, { t: "hello", name, v: version });
    else
      pending.set(
        id,
        setTimeout(() => net.drop(id), 5000),
      );
  }
  function data(id, m) {
    if (host) {
      if (room.members.has(id)) {
        room.command(id, m, performance.now());
        return;
      }
      if (!pending.has(id)) return;
      clearTimeout(pending.get(id));
      pending.delete(id);
      const error = room.add(id, m.t === "hello" ? m : null);
      if (error) {
        net.send(id, { t: "reject", error });
        setTimeout(() => net.drop(id), 500);
        return;
      }
      net.send(id, { t: "welcome", id, v: version });
      publish();
    } else {
      if (m.t === "reject") {
        fail(String(m.error).slice(0, 80));
        return;
      }
      if (
        m.t === "welcome" &&
        me === null &&
        Number.isSafeInteger(m.id) &&
        m.id > 0
      ) {
        if (m.v !== version) return fail("バージョンが異なります");
        me = m.id;
        return;
      }
      if (
        m.t !== "state" ||
        !validState(m.state) ||
        !m.state.list.some((p) => p.id === me)
      )
        return fail("ホストのデータが不正です");
      if (!active) ready(code);
      ui.state(m.state, me);
    }
  }
  function lost(id, stage) {
    if (!host)
      return fail(
        active
          ? "ホストとの通信が切れました"
          : "ホストと接続できません（" +
              stage +
              "）。回線のWebRTC対応を確認してください",
      );
    clearTimeout(pending.get(id));
    pending.delete(id);
    if (room.members.delete(id)) publish();
  }
  if (solo) ready("練習");
  else {
    deadline = setTimeout(
      () =>
        fail(
          "接続がタイムアウトしました。回線やWebRTCの利用制限を確認してください",
        ),
      28000,
    );
    try {
      net = transport(host, host ? makeCode() : code, {
        ready,
        open,
        data,
        lost,
        fail,
        notice: ui.notice,
      });
    } catch (e) {
      fail("通信機能を開始できません。WebRTC対応ブラウザで開いてください");
    }
  }
  return { close, command };
}
