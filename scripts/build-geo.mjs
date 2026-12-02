// Builds public/geo/countries.geojson from Natural Earth 1:50m (world-atlas).
// Each feature gets: iso3 (null for territories), name, kind.
//   kind = "country"   one of the 195 counted countries
//        = "disputed"  partially recognised / contested area, not counted
//        = "territory" dependency of another state, not counted
//        = "antarctica"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const countries = require("world-countries");
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"));

const counted = countries.filter((c) => c.unMember || ["VAT", "PSE"].includes(c.cca3));
const byNumeric = new Map(counted.map((c) => [c.ccn3, c]));
const DISPUTED = new Set(["Kosovo", "Taiwan", "W. Sahara", "N. Cyprus", "Somaliland", "Siachen Glacier"]);

const round = (n) => Math.round(n * 100) / 100;
const roundCoords = (coords) =>
  typeof coords[0] === "number" ? [round(coords[0]), round(coords[1])] : coords.map(roundCoords);

// Rings that cross the antimeridian (Russia, Fiji) jump from +180 to -180 and smear across a flat map.
// Unwrap them by moving their western points east by 360°.
const unwrapRing = (ring) => {
  const crosses = ring.some((p, i) => i > 0 && Math.abs(p[0] - ring[i - 1][0]) > 180);
  return crosses ? ring.map(([x, y]) => [x < 0 ? x + 360 : x, y]) : ring;
};
const unwrap = (geom) =>
  geom.type === "Polygon"
    ? { ...geom, coordinates: geom.coordinates.map(unwrapRing) }
    : { ...geom, coordinates: geom.coordinates.map((poly) => poly.map(unwrapRing)) };

const fc = feature(topo, topo.objects.countries);
// Antarctica is a polar ring that cannot be filled correctly in Web Mercator; it is not one of the 195.
fc.features = fc.features.filter((f) => f.properties.name !== "Antarctica");
const features = fc.features.map((f) => {
  const c = byNumeric.get(f.id);
  const name = f.properties.name;
  const kind = c ? "country" : name === "Antarctica" ? "antarctica" : DISPUTED.has(name) ? "disputed" : "territory";
  return {
    type: "Feature",
    id: undefined,
    properties: { iso3: c ? c.cca3 : null, name: c ? c.name.common : name, kind },
    geometry: (() => { const g = unwrap(f.geometry); return { ...g, coordinates: roundCoords(g.coordinates) }; })(),
  };
});

const missing = counted.filter((c) => !features.some((f) => f.properties.iso3 === c.cca3));
mkdirSync("public/geo", { recursive: true });
writeFileSync("public/geo/countries.geojson", JSON.stringify({ type: "FeatureCollection", features }));
console.log(`features: ${features.length}; counted countries without polygon (rendered as points): ${missing.map((m) => m.cca3).join(", ") || "none"}`);
