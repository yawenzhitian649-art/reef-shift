import { transport } from "../network/transport.js?v=021";
import { trace, report } from "../network/diagnostics.js";
import { makeCode } from "../network/local.js";
export function installProbe() {
  const panel = document.createElement("dialog");
  panel.id = "probe";
  panel.innerHTML =
    '<button id="pClose">閉じる</button><h2>通信テスト</h2><div id="pTools">信頼できる相手と2台で同じ開発版を開きます。接続相手にIPアドレスが伝わる場合があります。<div><button id="pHost">① テストを作る</button><input id="pCode" placeholder="6文字コード" maxlength="6" autocomplete="off"><button id="pJoin">② 参加する</button></div></div><div id="pStatus"></div><pre></pre>';
  document.body.append(panel);
  const $ = (s) => panel.querySelector(s),
    status = $("#pStatus"),
    log = $("pre");
  let net, timer, ping, timeout;
  function finish() {
    clearInterval(ping);
    clearTimeout(timeout);
    net?.close();
    net = null;
  }
  function open(test) {
    $("#pTools").hidden = !test;
    status.textContent = test
      ? globalThis.RTCPeerConnection
        ? "WebRTC 対応　／　データ往復は未確認"
        : "WebRTC 非対応"
      : "通信記録";
    panel.showModal();
    const draw = () => {
      const value = report() || "まだ通信記録はありません";
      if (log.textContent !== value) {
        log.textContent = value;
        log.scrollTop = log.scrollHeight;
      }
    };
    draw();
    timer = setInterval(draw, 400);
  }
  panel.onclose = () => {
    finish();
    clearInterval(timer);
  };
  $("#pClose").onclick = () => panel.close();
  function start(host) {
    let key = host ? makeCode() : $("#pCode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(key)) {
      status.textContent = "6文字のテストコードを入力してください";
      return;
    }
    finish();
    trace("通信テスト開始");
    status.textContent = "接続中…";
    const fail = (reason) => {
      finish();
      status.textContent = reason;
      trace(reason);
    };
    timeout = setTimeout(
      () => fail("応答なし　" + (net?.diagnostic() || "")),
      host ? 180000 : 64000,
    );
    net = transport(
      host,
      key,
      {
        ready(code) {
          key = code;
          status.textContent = "テストコード　" + code + "　／　相手の参加待ち";
        },
        notice(t) {
          status.textContent = t;
        },
        open(id) {
          status.textContent = "通信路が開きました。往復を確認中";
          let sent;
          net.pingId = id;
          net.mark = () => (sent = performance.now());
          net.accept = (m) => m.at === sent;
          const send = () => {
            if (net) net.send(id, { t: "ping", at: net.mark() });
          };
          clearInterval(ping);
          ping = setInterval(send, 1500);
          send();
        },
        data(id, m) {
          if (!Number.isFinite(m.at)) return;
          if (m.t === "ping") net.send(id, { t: "pong", at: m.at });
          if (m.t === "pong" && id === net.pingId && net.accept?.(m)) {
            clearTimeout(timeout);
            status.textContent =
              "データ往復成功　" + Math.round(performance.now() - m.at) + " ms";
          }
        },
        fail,
        lost(_, stage) {
          if (host) {
            clearInterval(ping);
            status.textContent = "テストコード　" + key + "　／　再接続待ち";
            clearTimeout(timeout);
            timeout = setTimeout(() => fail("テスト終了"), 120000);
          } else fail("テスト終了　" + stage);
        },
      },
      "orbit-probe-",
    );
  }
  $("#pHost").onclick = () => start(true);
  $("#pJoin").onclick = () => start(false);
  document.querySelector("#diagnose").onclick = () => open(true);
  document.querySelector("#log").onclick = () => open(false);
}
