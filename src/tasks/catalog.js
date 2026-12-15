import { inReach, doors } from "../maps/equipment.js";
export const jobs = [
  ["配線の接続", "common", "電気室", 500],
  ["カード読み取り", "common", "ラウンジ 管理室 管理室", 300],
  ["エンジン調整", "short", "エンジン室", 250],
  ["フィルター清掃", "short", "医務室 作業ハブ 酸素室", 400],
  ["航路設定", "short", "通信室 連絡デッキ ブリッジ", 400],
  ["データ転送", "long", "通信室", 4500],
  ["燃料補給", "long", "保管庫 保管庫 貨物庫", 3100],
  ["サンプル分析", "long", "医務室 研究室 研究室", 5000],
];
export const faults = [
  ["停電", "電気室"],
  ["通信障害", "通信室"],
  ["酸素異常", "医務室 研究室 酸素室", true],
  ["機関異常", "エンジン室", true],
  ["ドア閉鎖", "保管庫 保管庫 貨物庫"],
];
export const available = [
  [0, 1, 3, 4],
  [0, 1, 2, 3, 4],
  [0, 1, 2, 3, 4],
];
export const station = (spec, map) =>
  spec.split(" ")[map] || spec.split(" ")[0];
export function pick(type, n) {
  const ids = jobs.flatMap((j, i) => (j[1] === type ? [i] : []));
  return Array.from(
    { length: n },
    () => ids.splice(Math.floor(Math.random() * ids.length), 1)[0],
  );
}
export function assign(match) {
  const o = match.opt,
    common = pick("common", o.common);
  for (const p of match.all()) {
    p.order = [...common, ...pick("short", o.short), ...pick("long", o.long)];
    p.work = null;
    p.spent = {};
  }
  match.readyAt = match.now;
}
export function pause(p, now) {
  const w = p.work;
  if (w && !w.repair)
    p.spent[w.id] = (p.spent[w.id] || 0) + Math.max(0, now - w.now);
  p.work = null;
}
export function clearFault(g) {
  if (!g.fault) return;
  g.fault = null;
  g.readyAt = g.now + g.opt.cooldown * 1000;
}
export function expire(g) {
  if (g.phase !== "field" || !g.fault || g.now < g.fault.end) return;
  if (faults[g.fault.id][2]) {
    g.failure = faults[g.fault.id][0] + "・時間切れ";
    g.check();
  } else clearFault(g);
}
export function operate(g, p, m, bad) {
  const { now, map, opt } = g,
    room = map.roomAt(p.x, p.y),
    id = m.id;
  if (m.t === "pause") {
    pause(p, now);
    return;
  }
  if (m.t === "fault") {
    if (id === 4 && (!Number.isInteger(m.door) || !doors[map.id][m.door]))
      return;
    if (
      !bad ||
      p.out ||
      g.helpers?.has(p.id) ||
      g.fault ||
      now < g.readyAt ||
      !available[map.id].includes(id) ||
      !opt["enable" + id]
    )
      return;
    const seconds =
      opt["time" + id] +
      (faults[id][2] && g.alive().length <= 6 ? opt.grace : 0);
    g.helpers = new Set();
    g.fault = {
      id,
      door: id === 4 ? m.door : null,
      end: now + seconds * 1000,
      stamp: now,
    };
    if (id === 1) for (const q of g.all()) pause(q, now);
    return;
  }
  if (bad || !Number.isInteger(id)) return;
  const repair = m.repair === true,
    def = repair ? faults[id] : jobs[id];
  if (!def) return;
  if (repair) {
    if (
      p.out ||
      g.helpers?.has(p.id) ||
      g.fault?.id !== id ||
      m.stamp !== g.fault.stamp ||
      (id !== 4 && room !== station(def[1], map.id))
    )
      return;
  } else if (
    g.fault?.id === 1 ||
    !p.order.includes(id) ||
    p.tasks.has(id) ||
    !inReach(map, p, id)
  )
    return;
  if (m.t === "begin") {
    pause(p, now);
    p.work = { id, repair, now, stamp: m.stamp };
  }
  const w = p.work;
  if (
    m.t !== "finish" ||
    !w ||
    w.id !== id ||
    w.repair !== repair ||
    w.stamp !== m.stamp ||
    now - w.now + (repair ? 0 : p.spent[id] || 0) < (repair ? 250 : def[3])
  )
    return;
  p.work = null;
  if (repair) {
    g.helpers.add(p.id);
    g.resolveRepair();
  } else {
    p.tasks.add(id);
    g.check();
  }
}
