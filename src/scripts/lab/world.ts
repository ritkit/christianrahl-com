// World outline for the /lab map, built at build time only (never shipped as JS).
// Data: world-atlas countries-110m (Natural Earth, public domain, TopoJSON). Projection: Equal Earth, Antarctica
// dropped. Served as the static file /lab/world.svg (src/pages/lab/world.svg.ts) and used as a CSS mask, so it is
// cached separately from the page and takes the theme's land colour. lab.ts places the dots with the same projection
// (equalEarth() in world-constants.ts, with the scale/translate this file computes).
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { geoEqualEarth, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import world from "world-atlas/countries-110m.json";
import { MAP_W, MAP_H } from "./world-constants";

const ANTARCTICA = "010";

function land(): FeatureCollection {
  const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
  const all = feature(topo, topo.objects.countries) as FeatureCollection;
  return { type: "FeatureCollection", features: all.features.filter((f) => String(f.id) !== ANTARCTICA) };
}

const fc = land();
const projection = geoEqualEarth().fitExtent([[2, 2], [MAP_W - 2, MAP_H - 2]], fc);

/** Scale and translate of the fitted projection: lab.ts needs them to place the dots */
export const PROJ = { k: projection.scale(), tx: projection.translate()[0], ty: projection.translate()[1] };

/** One SVG path `d` for every country, whole-pixel precision (the map is drawn at most ~740 px wide) */
export function worldPath(): string {
  return geoPath(projection).digits(0)(fc) ?? "";
}

export function worldSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${MAP_H}"><path d="${worldPath()}"/></svg>`;
}
