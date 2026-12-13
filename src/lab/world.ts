// World outline for the /lab map, built at build time (runs in the page frontmatter, never shipped as JS).
// countries.json: Natural Earth country outlines (public domain). Equirectangular, lat 84..-58 (Antarctica
// dropped, as in Lighthouse), 1000 wide. lab.ts uses the same projection for the dots.
import countries from "./countries.json";

import { LAT1, project } from "./world-constants";
export { MAP_W, MAP_H } from "./world-constants";

type Ring = number[][];
interface Feature {
  geometry: { type: string; coordinates: unknown };
}

function ring(points: Ring): string {
  const out: [number, number][] = [];
  let last: [number, number] | null = null;
  for (const [lon, lat] of points) {
    const p = project(lon, lat);
    // drop points closer than 0.8 px to the last one: keeps the HTML small
    if (last && Math.abs(p[0] - last[0]) < 0.8 && Math.abs(p[1] - last[1]) < 0.8) continue;
    out.push(p);
    last = p;
  }
  if (out.length < 3) return "";
  return "M" + out.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") + "Z";
}

/** One SVG path `d` for every country outline */
export function worldPath(): string {
  const parts: string[] = [];
  for (const f of (countries as { features: Feature[] }).features) {
    const g = f.geometry;
    const polys = (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as Ring[][];
    for (const poly of polys) {
      if (Math.max(...poly[0].map((p) => p[1])) < LAT1) continue;
      parts.push(ring(poly[0]));
    }
  }
  return parts.join("");
}
