export default {
  id: "impostor",
  team: "impostor",
  name: "インポスター",
  description: "船内に潜伏する",
  button: null,
  ability: null,
  cooldown: 0,
  settings: {},
  canUse: () => false,
  use() {},
  wins: (s) => s.winner === "impostor",
  onEvent() {},
};
