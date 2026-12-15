import { listRoles } from "./registry.js";
export const defaults = () =>
  listRoles().map((r) => [
    r.initial,
    r.id === "crew" ? 15 : r.id === "sidekick" ? 0 : 1,
    r.id === "echo" ? 30 : r.cooldown,
    r.settings.range || 0,
    r.uses,
    r.duration,
    r.optional ? 0 : 1,
    r.goal || 0,
    0,
    ["meeting", "swap", "guess"].includes(r.mode) ? 1 : 0,
    ["niceGuess", "evilGuess", "sheriff"].includes(r.id) ? 1 : 0,
    r.team === "third" && r.id !== "opportunist" ? 1 : 0,
    1,
  ]);
export const limits = [100, 15, 180, 2000, 99, 180, 1, 15, 3, 1, 1, 1, 15];
export const validRules = (a) =>
  Array.isArray(a) &&
  a.length === listRoles().length &&
  a.every(
    (v) =>
      Array.isArray(v) &&
      [7, 13].includes(v.length) &&
      v.every(
        (x, i) =>
          Number.isFinite(x) &&
          x >= 0 &&
          x <= limits[i] &&
          ([2, 5].includes(i) || Number.isInteger(x)),
      ),
  );
export function thirdSlots(n, opt) {
  return Math.min(n, opt.thirdAuto ? Math.floor(n / 6) : opt.thirdCount);
}
export function deal(players, rules, opt = { thirdAuto: true }) {
  const bag = [...players],
    n = bag.length,
    roles = listRoles();
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  shuffle(bag);
  for (const p of bag) p.job = "crew";
  const basic = rules[roles.findIndex((r) => r.id === "impostor")];
  const slots = {
    impostor: n >= 4 ? Math.min(n, basic[1]) : 0,
    third: thirdSlots(n, opt),
    crew: n,
  };
  for (const slot of ["impostor", "third", "crew"]) {
    const tickets = [];
    for (const [i, r] of roles.entries()) {
      if (!r.optional || r.slot !== slot || !rules[i][6]) continue;
      for (let j = 0; j < rules[i][1]; j++)
        if (Math.random() * 100 < rules[i][0]) tickets.push(r.id);
    }
    shuffle(tickets);
    while (
      slots[slot] > 0 &&
      bag.length &&
      (tickets.length || slot === "impostor")
    ) {
      bag.pop().job = tickets.pop() || "impostor";
      slots[slot]--;
    }
  }
}
