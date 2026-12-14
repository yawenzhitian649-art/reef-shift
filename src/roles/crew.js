export default {
  id: "crew",
  team: "crew",
  name: "クルー",
  description: "船内設備を維持する",
  button: null,
  ability: null,
  cooldown: 0,
  settings: {},
  canUse: () => false,
  use() {},
  wins: (s) => s.winner === "crew",
  onEvent() {},
};
