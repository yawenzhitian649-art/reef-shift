// Provisional No.011. Passive roles never grant the ordinary impostor action.
const passive = {
  origin: "MOD系",
  initial: 0,
  cooldown: 0,
  settings: {},
  canUse: () => false,
  use() {},
  onEvent() {},
  ability: null,
  button: null,
  tasks: false,
};
export const madmate = {
  ...passive,
  id: "madmate",
  name: "マッドメイト",
  icon: "◈",
  slot: "crew",
  team: "impostor",
  countAs: "crew",
  recommended: [6, 15],
  description:
    "クルー枠の協力者。会議で支援する。キルなし。ベントや復旧は設定に従う。",
  condition: "インポスター勝利時に共勝利",
  wins: (s) => s.winner === "impostor",
};
const pack = {
  ...passive,
  team: "third",
  countAs: "pack",
  recommended: [7, 15],
  condition: "本体ジャッカル生存・インポスター本体不在で一味が生存者の半数以上",
  wins: (s, p) => s.earned?.has(p.id) || false,
  achieved: (live) =>
    live.some((p) => p.job === "jackal") &&
    !live.some((p) => p.countAs === "impostor") &&
    live.filter((p) => p.countAs === "pack").length * 2 >= live.length,
};
export const jackal = {
  ...pack,
  id: "jackal",
  name: "ジャッカル",
  icon: "◆",
  slot: "third",
  button: "◆",
  ability: "キル",
  attack: true,
  canUse: (p) => !p.out,
  cooldown: 25,
  settings: { range: 145 },
  description:
    "最寄りの一味以外をキル。許可時は同じ範囲のクルーを勧誘。再使用時間を共有。",
};
export const sidekick = {
  ...pack,
  id: "sidekick",
  name: "サイドキック",
  slot: "conversion",
  icon: "◇",
  description:
    "勧誘でのみ転向。一味の勝利を支援。キル・追加勧誘・自動昇格なし。",
};
