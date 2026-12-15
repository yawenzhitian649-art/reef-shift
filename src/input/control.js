export function controls(stick, act, stop, blocked) {
  const keys = new Set(),
    surface = document.querySelector("canvas");
  let id = null,
    v = [0, 0],
    cx,
    cy,
    r;
  function drag(e) {
    if (e.pointerId !== id) return;
    const dx = e.clientX - cx,
      dy = e.clientY - cy,
      length = Math.hypot(dx, dy);
    const reach = r * 0.52,
      k = Math.max(reach, length);
    v = [dx / k, dy / k];
    // Beyond the inner handle's travel, slide the base under the finger.
    if (length > reach) {
      cx = e.clientX - v[0] * reach;
      cy = e.clientY - v[1] * reach;
    }
    stick.style.left = cx + "px";
    stick.style.top = cy + "px";
    stick.firstChild.style.transform =
      "translate(" + v[0] * reach + "px," + v[1] * reach + "px)";
  }
  function reset() {
    const active = id !== null || keys.size;
    keys.clear();
    id = null;
    v = [0, 0];
    stick.hidden = true;
    if (active) stop();
  }
  surface.onpointerdown = (e) => {
    if (
      id !== null ||
      e.button !== 0 ||
      e.clientX >= innerWidth / 2 ||
      stick.parentElement.hidden ||
      blocked()
    )
      return;
    surface.setPointerCapture(e.pointerId);
    id = e.pointerId;
    cx = e.clientX;
    cy = e.clientY;
    stick.hidden = false;
    r = stick.getBoundingClientRect().width / 2;
    drag(e);
  };
  surface.onpointermove = drag;
  surface.onpointercancel =
    surface.onlostpointercapture =
    surface.onpointerup =
      (e) => {
        if (e.pointerId === id) reset();
      };
  window.onblur = reset;
  window.addEventListener("resize", reset);
  document.addEventListener("visibilitychange", reset);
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
