// Optional artwork in world coordinates, indexed like plans.js.
// Example: {background:'small.webp', furniture:[['seat.png',x,y,width,height]]}
export const artwork = [null, null, null];
async function load(file) {
  const image = new Image(),
    path = "assets/maps/" + file;
  image.src = window.art?.[path] || path;
  await image.decode();
  return image;
}
export async function installArt(map, pack = artwork[map.id]) {
  if (!pack) return;
  const floor = await load(pack.background);
  if (Math.abs(floor.width / floor.height - map.w / map.h) > 0.01)
    throw Error("背景の縦横比が一致しません");
  const pieces = await Promise.all(
    pack.furniture.map(async ([file, ...box]) => [await load(file), ...box]),
  );
  const platform = pack.platform
    ? { canvas: await load(pack.platform) }
    : map.platform;
  map.layer = floor;
  map.fullArt = true;
  map.furniture = pieces;
  map.platform = platform;
}
