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
export const listRoles = () => Array.from(roles.values());
export const lookup = (id) => roles.get(id);
export function activate(p, time) {
  const r = lookup(p.role);
  if (time < p.ready || !r.canUse(p)) return false;
  r.use(p, time);
  p.ready = time + r.cooldown;
  return true;
}
