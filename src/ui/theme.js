// Presentation preferences never enter Room, match snapshots or network packets.
export const theme = {
  font: 'system-ui,"Noto Sans JP",sans-serif',
  accent: "#67ffdf",
  steel: "#50677e",
  ink: "#050c16",
  unit: "16px",
  press: "105ms",
  tap: [670, 980],
};
export const classic = () =>
  document.documentElement.dataset.skin === "classic";
export function initializeTheme() {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme))
    if (typeof value === "string") root.style.setProperty("--ui-" + key, value);
  const control = document.querySelector("#skin");
  function set(old) {
    root.dataset.skin = old ? "classic" : "terminal";
    control.textContent = old ? "端末デザインへ" : "旧デザインへ";
  }
  let old = false;
  try {
    old = localStorage.getItem("orbit.skin") === "classic";
  } catch {}
  set(old);
  control.onclick = () => {
    set(!classic());
    try {
      localStorage.setItem("orbit.skin", root.dataset.skin);
    } catch {}
  };
}
const ship = typeof Image === "undefined" ? {} : new Image();
ship.src =
  globalThis.art?.["assets/interface/cruise.webp"] ||
  "assets/interface/cruise.webp";
export function titleBackdrop(c, w, h, t) {
  if (classic() || !ship.naturalWidth) return false;
  const zoom = Math.max(w / ship.naturalWidth, h / ship.naturalHeight) * 1.03,
    a = ship.naturalWidth * zoom,
    b = ship.naturalHeight * zoom;
  c.drawImage(
    ship,
    (w - a) / 2,
    (h - b) / 2 + Math.sin(t * 0.3) * h * 0.009,
    a,
    b,
  );
  return true;
}
