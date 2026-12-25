"use client";
import { useData } from "./ui";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
async function boundaries() {
  const json: FeatureCollection<Polygon | MultiPolygon> = await (
    await fetch("/states.json")
  ).json();
  return json.features.map(({ geometry: g, properties: p }) => {
    const rings = g.type === "Polygon" ? g.coordinates : g.coordinates.flat();
    return {
      name: String(p?.shapeName),
      d: rings
        .map(
          (r) =>
            "M" +
            r
              .map(([x, y]) =>
                [(x - 68).toFixed(2), (38 - y).toFixed(2)].join(","),
              )
              .join(" ") +
            "Z",
        )
        .join(" "),
    };
  });
}
export function Atlas({ places }: { places: string[] }) {
  const regions = useData(boundaries);
  const names = places.map((x) => x.trim().toLowerCase());
  return (
    <figure style={{ maxWidth: 430, margin: "24px auto" }}>
      <svg
        viewBox="-1 -1 33 34"
        role="img"
        aria-label="Indian states matching confirmed destinations"
      >
        {regions?.map((r) => (
          <path
            key={r.name}
            d={r.d}
            stroke="#f7efdf"
            strokeWidth=".065"
            fill={names.includes(r.name.toLowerCase()) ? "#c94329" : "#96ac90"}
          >
            <title>{r.name}</title>
          </path>
        ))}
      </svg>
      <figcaption>
        India · Approximate regions · DataMeet via geoBoundaries
      </figcaption>
    </figure>
  );
}
