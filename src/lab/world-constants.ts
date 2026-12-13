// Map projection shared by the build-time outline (world.ts) and the browser dots (scripts/lab.ts).
// Kept apart from world.ts so the browser bundle never includes the country outlines.
export const MAP_W = 1000;
export const LAT0 = 84;
export const LAT1 = -58;
export const MAP_H = Math.round((MAP_W * (LAT0 - LAT1)) / 360);

/** Equirectangular, lat 84..-58 (Antarctica dropped, as in Lighthouse) */
export function project(lon: number, lat: number): [number, number] {
  const la = Math.max(Math.min(lat, LAT0), LAT1);
  return [((lon + 180) / 360) * MAP_W, ((LAT0 - la) / (LAT0 - LAT1)) * MAP_H];
}
