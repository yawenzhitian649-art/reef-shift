// Label, initial value, min, max, step. Boolean options are switches.
export const schema = {
  crewSight: ["クルーの視界 ×", 1, 0.5, 2, 0.25],
  badSight: ["インポスターの視界 ×", 1, 0.5, 2, 0.25],
  calls: ["緊急会議 回", 1, 0, 9, 1],
  delay: ["会議クールダウン 秒", 0, 0, 120, 5],
  discuss: ["議論時間 秒", 0, 0, 180, 5],
  vote: ["投票時間 秒", 90, 10, 300, 5],
  anonymous: ["匿名投票", true],
  reveal: ["追放時に役職を公開", false],
  tasks: ["タスク数／人", 3, 1, 6, 1],
};
export const defaultOptions = () =>
  Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, v[1]]));
export function validOptions(o) {
  return (
    o &&
    Object.keys(o).length === Object.keys(schema).length &&
    Object.entries(schema).every(([k, [, v, min, max, step]]) =>
      typeof v === "boolean"
        ? typeof o[k] === "boolean"
        : Number.isFinite(o[k]) &&
          o[k] >= min &&
          o[k] <= max &&
          Number.isInteger((o[k] - min) / step),
    )
  );
}
