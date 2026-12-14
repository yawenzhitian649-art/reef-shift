const history = [];
export const routes = new Map();
export function trace(line) {
  history.push(new Date().toLocaleTimeString("ja-JP") + "  " + line);
  if (history.length > 120) history.shift();
}
export const report = () => [...routes.values(), ...history].join("\n");
export function selected(stats) {
  const rows = [];
  stats.forEach((r) => rows.push(r));
  const id = rows.find(
    (r) => r.type === "transport" && r.selectedCandidatePairId,
  )?.selectedCandidatePairId;
  const pair =
    rows.find((r) => r.id === id && id) ||
    rows.find(
      (r) =>
        r.type === "candidate-pair" &&
        r.state === "succeeded" &&
        (r.selected || r.nominated),
    );
  if (!pair) return null;
  const a = stats.get(pair.localCandidateId),
    b = stats.get(pair.remoteCandidateId);
  if (!a || !b) return null;
  const kind = [a, b].some((x) => x.candidateType === "relay")
    ? "TURN中継"
    : "直接";
  return (
    kind +
    "  " +
    a.candidateType +
    " → " +
    b.candidateType +
    " / " +
    (a.relayProtocol || a.protocol || "?") +
    (Number.isFinite(pair.currentRoundTripTime)
      ? " / " + Math.round(pair.currentRoundTripTime * 1000) + " ms"
      : "")
  );
}
export function monitor(pc, id) {
  const log = (line) => trace("#" + id + " " + line);
  let disposed = false,
    last = "";
  async function read() {
    try {
      const value = selected(await pc.getStats());
      if (disposed || !value) return;
      routes.set(id, "#" + id + " " + value);
      if (last !== value.split(" / ").slice(0, 2).join("/")) {
        log(value);
        last = value.split(" / ").slice(0, 2).join("/");
      }
    } catch {
      if (!last) {
        log("経路統計を取得できません");
        last = "?";
      }
    }
  }
  for (const [event, key] of [
    ["icegatheringstatechange", "iceGatheringState"],
    ["iceconnectionstatechange", "iceConnectionState"],
    ["connectionstatechange", "connectionState"],
    ["signalingstatechange", "signalingState"],
  ]) {
    pc?.addEventListener(event, () => {
      log(key + " " + pc[key]);
      if (pc[key] === "connected") read();
    });
  }
  pc?.addEventListener("icecandidate", (e) =>
    log(
      e.candidate
        ? "候補 " +
            (e.candidate.type || "不明") +
            " " +
            (e.candidate.protocol || "")
        : "候補収集終了",
    ),
  );
  pc?.addEventListener("icecandidateerror", (e) =>
    log(
      (e.url?.startsWith("turn") ? "TURN" : "STUN") + " エラー " + e.errorCode,
    ),
  );
  const interval = setInterval(() => {
    if (
      pc?.iceConnectionState === "connected" ||
      pc?.iceConnectionState === "completed"
    )
      read();
  }, 5000);
  return {
    read,
    stop() {
      disposed = true;
      clearInterval(interval);
      routes.delete(id);
    },
  };
}
