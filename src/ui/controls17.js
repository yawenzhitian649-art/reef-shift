// Single-colour paths preserve the existing control positions and hit targets.
const paths = {
  settings:
    "M14 3h4l1 4 3 1 4-2 3 4-3 3v5l3 3-3 5-4-2-3 1-1 4h-4l-1-4-3-1-4 2-3-5 3-3v-5l-3-3 3-4 4 2 3-1Z M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z",
  map: "M3 7l8-3 10 4 8-3v20l-8 3-10-4-8 3ZM11 4v20M21 8v20M7 18l6-6 6 5 6-6",
  use: "M10 16V5a2 2 0 0 1 4 0v9-5a2 2 0 0 1 4 0v5-3a2 2 0 0 1 4 0v4-2a2 2 0 0 1 4 0v7c0 4-4 9-4 9H12L4 18q-1-4 3-3l4 4M4 4l2 2m14-4-2 2M2 10h3",
  report:
    "M5 25h22v4H5ZM8 25V15a8 8 0 0 1 16 0v10M12 18v-3q0-3 3-3M16 2v2M3 6l3 3m20 0 3-3M1 16h3m24 0h3",
};
export function fitControls() {
  for (const [id, d] of Object.entries(paths)) {
    const node = document.getElementById(id),
      color =
        { use: "#8cfff0", map: "#93ebff", report: "#ffd8af" }[id] || "#f3faff";
    const svg =
      '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path stroke="' +
      color +
      '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none" d="' +
      d +
      '"/></svg>';
    node.style.setProperty(
      "--symbol",
      'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")',
    );
    if (!node.textContent) node.textContent = node.getAttribute("aria-label");
  }
}
