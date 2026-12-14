export function controls(stick, act) {
  const keys = new Set();
  let id = null,
    v = [0, 0];
  function drag(e) {
    if (e.pointerId !== id) return;
    const { left, top, width } = stick.getBoundingClientRect(),
      r = width / 2;
    const x = e.clientX - left - r,
      y = e.clientY - top - r,
      k = Math.max(r * 0.56, Math.hypot(x, y));
    v = [x / k, y / k];
    stick.firstChild.style.transform =
      "translate(" + v[0] * r * 0.52 + "px," + v[1] * r * 0.52 + "px)";
  }
  function reset() {
    keys.clear();
    id = null;
    v = [0, 0];
    stick.firstChild.style.transform = "";
  }
  stick.onpointerdown = (e) => {
    if (id !== null) return;
    id = e.pointerId;
    stick.setPointerCapture(id);
    drag(e);
  };
  stick.onpointermove = drag;
  stick.onlostpointercapture =
    stick.onpointerup =
    stick.onpointercancel =
      (e) => {
        if (id === e.pointerId) reset();
      };
  window.onblur = reset;
  window.onkeydown = (e) => {
    if (stick.parentElement.hidden || document.querySelector("dialog[open]"))
      return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) act();
    }
    keys.add(e.code);
  };
  window.onkeyup = (e) => keys.delete(e.code);
  const down = (a, b) => keys.has(a) || keys.has(b);
  return {
    reset,
    read: () =>
      id !== null
        ? v
        : [
            down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
            down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
          ],
  };
}
