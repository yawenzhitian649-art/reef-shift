// Label, initial value, min, max, step. Boolean options are switches.
export const schema = {
  madKnows: ["インポスターを認識", false],
  madKnown: ["インポスター側から認識", false],
  madVent: ["ベント使用", false],
  madTasks: ["全タスク完了で認識", false],
  madRepair: ["妨害復旧", false],
  thirdAuto: ["第三陣営の初期枠を自動設定", true],
  thirdCount: ["手動の初期枠", 1, 0, 15, 1],
  thirdPromotion: ["本体全滅時にサイドキックを昇格", true],
  recruit: ["サイドキック勧誘", false],
  recruitLimit: ["勧誘上限（試合全体）", 1, 1, 15, 1],
  reconnect: ["再接続待機 秒（0で無効）", 15, 0, 120, 5],
  crewSight: ["クルーの視界 ×", 1, 0.5, 2, 0.25],
  badSight: ["インポスターの視界 ×", 1, 0.5, 2, 0.25],
  calls: ["緊急会議 回", 1, 0, 9, 1],
  delay: ["会議クールダウン 秒", 0, 0, 120, 5],
  discuss: ["議論時間 秒", 0, 0, 180, 5],
  vote: ["投票時間 秒", 90, 10, 300, 5],
  anonymous: ["匿名投票", true],
  reveal: ["追放時に役職を公開", false],
  common: ["共通タスク", 1, 0, 2, 1],
  short: ["短時間タスク", 1, 0, 3, 1],
  long: ["長時間タスク", 1, 0, 3, 1],
  cooldown: ["妨害共通 CD 秒", 30, 0, 120, 5],
  helpers: ["復旧人数（上限）", 1, 1, 5, 1],
  grace: ["6人以下の緊急復旧 延長秒", 15, 0, 60, 5],
  ...Object.fromEntries(
    ["停電", "通信障害", "酸素異常（中・大）", "機関異常", "ドア閉鎖"].flatMap(
      (name, i) => [
        ["enable" + i, [name, true]],
        ["time" + i, [name + " 秒", [25, 25, 45, 45, 10][i], 5, 120, 5]],
      ],
    ),
  ),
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
