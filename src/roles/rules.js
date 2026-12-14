import { listRoles } from "./registry.js";
export const defaults = () =>
  listRoles().map((r) => [
    100,
    r.id === "crew" ? 15 : 1,
    r.cooldown,
    r.settings.range || 0,
    r.uses,
    r.duration,
    r.optional ? 0 : 1,
  ]);
export const validRules = (a) =>
  Array.isArray(a) &&
  a.length === listRoles().length &&
  a.every(
    (v) =>
      Array.isArray(v) &&
      v.length === 7 &&
      v.every(
        (x, i) =>
          Number.isFinite(x) &&
          x >= 0 &&
          x <= [100, 15, 90, 600, 99, 120, 1][i] &&
          (i === 2 || i === 5 || Number.isInteger(x)),
      ),
  );
export const teamLimits = new Map([
  ["impostor", (n) => Math.min(3, Math.max(1, Math.floor((n - 1) / 2)))],
]);
export function deal(players, rules) {
  const bag = [...players],
    n = bag.length;
  for (let i = n - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  const pool = bag.slice();
  for (const p of bag) p.job = "crew";
  const roles = listRoles(),
    used = new Map();
  for (let i of roles
    .map((_, i) => i)
    .sort(
      (a, b) =>
        Number(roles[b].team === "impostor") -
        Number(roles[a].team === "impostor"),
    )) {
    const r = roles[i];
    if (r.id === "crew" || (r.optional && !rules[i][6])) continue;
    const [rate, max] = rules[i];
    const count = Math.min(
      max,
      (teamLimits.get(r.team)?.(n) ?? n) - (used.get(r.team) || 0),
    );
    for (let j = 0; j < count && bag.length; j++)
      if (Math.random() * 100 < rate) {
        bag.pop().job = r.id;
        used.set(r.team, (used.get(r.team) || 0) + 1);
      }
  }
  if (n >= 4 && !used.get("impostor")) {
    const p = [...bag][0] || pool[0];
    p.job = "impostor";
  }
}
