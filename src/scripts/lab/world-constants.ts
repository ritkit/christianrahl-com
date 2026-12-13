// Map geometry shared by the build-time outline (world.ts) and the browser dots (scripts/lab.ts).
// Kept apart from world.ts so the browser bundle never includes the map data or d3.
export const MAP_W = 1000;
export const MAP_H = 440;

const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796;
const M = Math.sqrt(3) / 2;

/** Equal Earth projection (Šavrič, Patterson & Jenny 2018), same formula as d3-geo's geoEqualEarth.
 *  k / tx / ty are the fitted scale and translate from world.ts (passed to the page as data attributes). */
export function equalEarth(lon: number, lat: number, k: number, tx: number, ty: number): [number, number] {
  const lam = (lon * Math.PI) / 180;
  const l = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const l2 = l * l, l6 = l2 * l2 * l2;
  const x = (lam * Math.cos(l)) / (M * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2)));
  const y = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2));
  return [tx + k * x, ty - k * y];
}
