import { Seats } from "./seats.js";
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
    room.presentations = !solo;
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
  const seats = host ? new Seats(room) : null;
  let key,
    windowSeconds = 0,
    retryUntil = 0,
    retryTimer,
    attemptTimer,
    generation = 0;
  function close(quit = false) {
    if (closed) return;
    if (quit && !host && active) net.send(0, { t: "quit" });
    generation++;
    clearTimeout(retryTimer);
    clearTimeout(attemptTimer);
    ui.wait?.(0);
    closed = true;
    clearTimeout(deadline);
    clearInterval(interval);
    pending.forEach(clearTimeout);
    pending.clear();
    if (quit) setTimeout(() => net?.close(), 120);
    else net?.close();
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
    for (const [link, { id }] of seats.byLink)
      net.send(link, {
        t: "state",
        state: room.view(id),
      });
    ui.state(room.view(0), me);
  }
  function ready(key) {
    clearTimeout(deadline);
    active = true;
    clearTimeout(retryTimer);
    clearTimeout(attemptTimer);
    if (retryUntil) {
      retryUntil = 0;
      ui.wait?.(0);
      ui.notice("再接続しました");
      return;
    }
    ui.enter(key, host, solo);
    if (host) publish();
    last = performance.now();
    let tick = 0;
    interval = setInterval(() => {
      if (retryUntil) {
        ui.wait?.(
          Math.max(1, Math.ceil((retryUntil - performance.now()) / 1000)),
        );
        return;
      }
      const now = performance.now(),
        [x, y] = ui.read();
      command({ t: "move", x, y, seq: ++seq });
      if (host) {
        seats.expire(now);
        room.tick(now, (now - last) / 1000);
        last = now;
        if (++tick % 2 === 0) publish();
        else ui.state(room.view(0), me);
      }
    }, 50);
  }
  function open(id) {
    if (!host)
      net.send(0, {
        t: "hello",
        name,
        v: version,
        ...(key ? { resume: me, key } : {}),
      });
    else
      pending.set(
        id,
        setTimeout(() => net.drop(id), 5000),
      );
  }
  function data(id, m) {
    if (host) {
      const seat = seats.byLink.get(id);
      if (seat) {
        if (m.t === "quit") {
          seats.lost(id, performance.now(), true);
          net.drop(id);
          publish();
          return;
        }
        room.command(seat.id, m, performance.now());
        return;
      }
      if (!pending.has(id)) return;
      clearTimeout(pending.get(id));
      pending.delete(id);
      const { error, busy, ...seatInfo } = seats.admit(
        id,
        m,
        performance.now(),
      );
      if (error) {
        net.send(id, { t: "reject", error, busy });
        setTimeout(() => net.drop(id), 500);
        return;
      }
      net.send(id, { t: "welcome", ...seatInfo, v: version });
      publish();
    } else {
      if (m.t === "reject") {
        if (m.busy && retryUntil) return retry();
        fail(String(m.error).slice(0, 80));
        return;
      }
      if (
        m.t === "welcome" &&
        (me === null || (retryUntil && me === m.id && key === m.key)) &&
        Number.isSafeInteger(m.id) &&
        m.id > 0
      ) {
        if (m.v !== version) return fail("バージョンが異なります");
        me = m.id;
        key = m.key;
        return;
      }
      if (
        m.t !== "state" ||
        !validState(m.state) ||
        typeof m.state.job !== "string" ||
        !m.state.list.some((p) => p.id === me)
      )
        return fail("ホストのデータが不正です");
      windowSeconds = m.state.options.reconnect;
      if (!active) ready(code);
      ui.state(m.state, me);
    }
  }
  function lost(id, stage) {
    if (!host && key && windowSeconds) return retry();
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
    seats.lost(id, performance.now());
    publish();
  }
  if (solo) ready("練習");
  else {
    deadline = setTimeout(
      () =>
        fail("接続タイムアウト（" + (net?.diagnostic() || "接続準備中") + "）"),
      64000,
    );
    connect();
  }
  function retry() {
    if (closed) return;
    generation++;
    active = false;
    net?.close();
    clearTimeout(attemptTimer);
    clearTimeout(retryTimer);
    if (!retryUntil) {
      retryUntil = performance.now() + windowSeconds * 1000;
      ui.wait?.(windowSeconds);
      clearTimeout(deadline);
      deadline = setTimeout(
        () => fail("ホストとの通信が切れました（再接続期限終了）"),
        windowSeconds * 1000,
      );
    }
    retryTimer = setTimeout(connect, 750);
  }
  function connect() {
    if (closed) return;
    const n = ++generation,
      guard =
        (fn) =>
        (...args) => {
          if (!closed && n === generation) fn(...args);
        };
    if (retryUntil) attemptTimer = setTimeout(guard(retry), 7000);
    try {
      net = transport(host, host ? makeCode() : code, {
        ready: guard(ready),
        open: guard(open),
        data: guard(data),
        lost: guard(lost),
        fail: guard((reason) =>
          !host && key && windowSeconds ? retry() : fail(reason),
        ),
        notice: guard(ui.notice),
      });
    } catch {
      if (retryUntil) retry();
      else fail("通信機能を開始できません");
    }
  }
  return {
    close: () => close(true),
    command,
    stop: () => command({ t: "move", x: 0, y: 0, seq: ++seq }),
  };
}
