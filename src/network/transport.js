import { trace, monitor } from "./diagnostics.js";
import { makeCode } from "./local.js";
const config = {
  secure: true,
  // Use PeerJS 1.5.5 default STUN and TURN servers.
};
const errors = {
  "socket-error":
    "PeerJS Cloudに接続できません。WebSocketの接続を確認してください",
  "socket-closed": "PeerJS Cloudとの通信が終了しました",
  "browser-incompatible": "このブラウザはWebRTCに対応していません",
  "peer-unavailable": "ルームが見つかりません。コードを確認してください",
  network:
    "PeerJS Cloudに接続できません（仲介通信）。ルーム作成・参加にはWebSocket接続が必要です",
  "unavailable-id": "コードが使用中です。再作成してください",
  webrtc: "WebRTC接続に失敗しました",
  "server-error": "仲介サーバーでエラーが発生しました",
};
function attempt(host, code, events, prefix) {
  let registered = false,
    reconnects = 0;
  let peer,
    closed = false,
    next = 1,
    tries = 0;
  const links = new Map();
  function send(id, data) {
    const c = links.get(id)?.c;
    if (
      c?.open &&
      c.dataChannel?.readyState === "open" &&
      c.dataChannel.bufferedAmount < 65536
    )
      try {
        c.send(data);
      } catch {
        drop(id);
      }
  }
  function stage(link) {
    if (!link) return "仲介サーバー応答待ち";
    return (
      link.stage +
      (link.unreachable?.size && !link.c.open
        ? " ／ " + [...link.unreachable].join("・") + " 到達エラー 701"
        : "")
    );
  }
  function drop(id) {
    const link = links.get(id);
    if (!link) return;
    links.delete(id);
    link.monitor?.stop();
    trace("#" + id + " 切断 " + stage(link));
    link.c.close();
    if (!closed) events.lost(id, stage(link));
  }
  function bind(c) {
    if (!c || closed || links.size >= 24 || (!host && links.size)) {
      c?.close();
      return;
    }
    const id = host ? next++ : 0;
    const link = { c, last: performance.now(), count: 0 };
    links.set(id, link);
    const pc = c.peerConnection;
    link.monitor = monitor(pc, id);
    link.stage = "接続応答待ち";
    link.unreachable = new Set();
    pc?.addEventListener("icecandidateerror", (e) => {
      if (e.errorCode === 701)
        link.unreachable.add(e.url?.startsWith("turn") ? "TURN" : "STUN");
    });
    pc?.addEventListener("signalingstatechange", () => {
      if (pc.remoteDescription) link.stage = "通信経路を確認中";
    });
    pc?.addEventListener("iceconnectionstatechange", () => {
      const state = pc.iceConnectionState;
      if (state === "checking") link.stage = "通信経路を確認中";
      if (state === "failed") link.stage = "通信経路の確立に失敗";
      if (state === "connected" || state === "completed")
        link.stage = "データ通信の開始待ち";
    });
    c.on("open", () => {
      if (!closed && links.has(id)) {
        trace("#" + id + " DataChannel 開通");
        link.monitor.read();
        events.open(id);
      }
    });
    c.on("close", () => drop(id));
    c.on("error", () => drop(id));
    c.on("data", (m) => {
      if (!links.has(id) || closed) return;
      if (
        ++link.count > 90 ||
        !m ||
        typeof m !== "object" ||
        JSON.stringify(m).length >
          (host ? (m.t === "rules" ? 8192 : 1024) : 32768)
      ) {
        drop(id);
        return;
      }
      link.last = performance.now();
      events.data(id, m);
    });
  }
  const timer = setInterval(() => {
    for (const [id, l] of links) {
      l.count = 0;
      if (performance.now() - l.last > (l.c.open ? 15000 : 20000)) drop(id);
    }
  }, 1000);
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    links.forEach((l) => l.monitor?.stop());
    links.clear();
    peer?.destroy();
  }
  function connect() {
    const key = prefix + code;
    trace("仲介サーバーに接続中");
    const current = (peer = new Peer(host ? key : undefined, config));
    current.on("open", () => {
      if (closed || current !== peer) return;
      trace("仲介サーバー接続済み");
      if (registered) {
        reconnects = 0;
        return;
      }
      registered = true;
      if (host) events.ready(code);
      else bind(peer.connect(key, { serialization: "json", reliable: true }));
    });
    current.on("connection", (c) => (host ? bind(c) : c.close()));
    current.on("error", (e) => {
      if (closed || peer !== current) return;
      if (host && e.type === "unavailable-id" && tries++ < 3) {
        peer = null;
        current.destroy();
        code = makeCode();
        connect();
        return;
      }
      if (host && ["peer-unavailable", "webrtc"].includes(e.type)) {
        events.notice("参加者との接続に失敗しました");
        return;
      }
      if (
        registered &&
        ["network", "socket-closed", "socket-error"].includes(e.type) &&
        links.size
      ) {
        events.notice("仲介通信が不安定です。確立済みの通信を維持します");
        return;
      }
      events.fail(
        errors[e.type] || "接続エラー " + e.type,
        e.type === "peer-unavailable",
      );
    });
    current.on("disconnected", () => {
      if (closed || peer !== current) return;
      if (!registered) return events.fail("仲介サーバーとの接続が切れました");
      const restore = () => {
        if (closed || peer !== current || !current.disconnected) return;
        if (reconnects++ >= 3) {
          if (!links.size) events.fail("仲介サーバーとの接続が切れました");
          else
            events.notice("仲介が切断されました。既存参加者のみ続行可能です");
          return;
        }
        trace("仲介の再接続 " + reconnects);
        try {
          current.reconnect();
        } catch {}
        setTimeout(restore, 4500);
      };
      setTimeout(restore, 1200);
    });
  }
  try {
    connect();
  } catch (e) {
    close();
    throw e;
  }
  return { send, drop, close, diagnostic: () => stage(links.get(0)) };
}
// Retry connection setup here. The session owns seat recovery after admission.
export function transport(host, code, events, prefix = "reefshift-") {
  let current,
    settled = false,
    closed = false,
    tries = 0,
    timer,
    serial = 0;
  function start() {
    const token = ++serial;
    function stop(reason, terminal = false) {
      if (closed || token !== serial) return;
      trace(reason);
      if (settled || terminal || tries >= 1) {
        events.fail(reason);
        return;
      }
      serial++;
      current?.close();
      tries++;
      trace("再試行 1/1");
      events.notice("接続を再試行しています");
      timer = setTimeout(start, 950);
    }
    try {
      current = attempt(
        host,
        code,
        {
          ...events,
          fail: stop,
          ready(k) {
            settled = true;
            events.ready(k);
          },
          open(id) {
            settled = true;
            events.open(id);
          },
          lost(id, stage) {
            if (!host && !settled) stop("接続失敗 " + stage);
            else events.lost(id, stage);
          },
        },
        prefix,
      );
    } catch {
      stop("WebRTCを開始できません", !globalThis.RTCPeerConnection);
    }
  }
  start();
  return {
    send: (...a) => current?.send(...a),
    drop: (id) => current?.drop(id),
    diagnostic: () => current?.diagnostic(),
    close() {
      closed = true;
      clearTimeout(timer);
      current?.close();
    },
  };
}
