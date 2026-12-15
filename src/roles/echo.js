export default {
  id: "echo",
  initial: 0,
  name: "音響士",
  team: "crew",
  origin: "オリジナル",
  recommended: [6, 15],
  description: "音波で周囲を照らす",
  button: "◎",
  ability: "ソナー",
  duration: 1,
  cooldown: 1.5,
  settings: { range: 190 },
  canUse: (p) => p.active,
  use(p, time) {
    p.wave = { x: p.x, y: p.y, time, range: this.settings.range };
  },
  wins: (state) => state.winner === "crew",
  onEvent(p, event) {
    if (event === "leave") p.active = false;
  },
};
