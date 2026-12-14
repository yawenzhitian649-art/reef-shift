export default {
  id: "impostor",
  team: "impostor",
  name: "インポスター",
  description: "船内に潜伏する",
  button: "キル",
  ability: "キル",
  cooldown: 20,
  settings: { range: 145 },
  canUse: () => false,
  use() {},
  wins: (s) => s.winner === "impostor",
  onEvent() {},
};
