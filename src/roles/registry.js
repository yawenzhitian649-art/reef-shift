import { additions } from "./catalog.js";
import { madmate, jackal, sidekick } from "./special.js";
import crew from "./crew.js";
import impostor from "./impostor.js";
import echo from "./echo.js";
const roles = new Map();
export const factions = {
  crew: "クルー",
  impostor: "インポスター",
  third: "第三陣営",
};
export function register(role) {
  if (
    !role.id ||
    !role.team ||
    !role.name ||
    !role.settings ||
    !Number.isFinite(role.cooldown) ||
    role.cooldown < 0 ||
    roles.has(role.id) ||
    !["canUse", "use", "wins", "onEvent"].every(
      (k) => typeof role[k] === "function",
    )
  )
    throw Error("Invalid role");
  roles.set(role.id, {
    recommended: [4, 15],
    initial: 100,
    slot: role.team,
    countAs: role.team,
    tasks: role.team === "crew",
    attack: role.id === "impostor",
    sabotage: role.id === "impostor",
    icon: { crew: "✦", echo: "◎", impostor: "▲" }[role.id] || "✧",
    condition:
      role.team === "crew"
        ? "全タスク完了または敵対勢力の排除"
        : "人数条件または重大妨害の成功",
    origin: "未分類",
    uses: 0,
    duration: 0,
    optional: !["crew", "impostor"].includes(role.id),
    ...role,
  });
}
register(echo);
register(crew);
register(impostor);
register(madmate);
register(jackal);
register(sidekick);
additions.forEach(register);
export const listRoles = () => Array.from(roles.values());
export const lookup = (id) => roles.get(id);
export function activate(p, time) {
  const r = lookup(p.role);
  if (time < p.ready || !r.canUse(p)) return false;
  r.use(p, time);
  p.ready = time + r.cooldown;
  return true;
}
