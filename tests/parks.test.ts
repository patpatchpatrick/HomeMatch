import { expect, test } from "vitest";
import { parseParkSample } from "../src/providers/osm/parks.js";

const tags = { leisure: "park", name: "Sample Park" };
const way = {
  id: 1,
  type: "way",
  tags,
  geometry: [
    { lat: 33, lon: -112 },
    { lat: 33, lon: -111 },
    { lat: 34, lon: -112 },
    { lat: 33, lon: -112 },
  ],
};
const osm3s = { timestamp_osm_base: "2026-12-14T00:00:00Z" };

test("a missing access tag remains unknown and polygon coordinates use longitude first", () => {
  const sample = parseParkSample({
    osm3s,
    elements: [way, { ...way, id: 2, tags: { ...tags, access: "yes" } }],
  });
  expect(sample.parks.map((p) => p.access)).toEqual(["unknown", "yes"]);
  expect(sample.parks[0]?.polygon.coordinates[0]?.[0]).toEqual([-112, 33]);
});

test("exclude restricted sites, non-park features and incomplete shapes", () => {
  const bad = [
    { access: "private" },
    { access: "no" },
    { access: "customers" },
    { ownership: "private" },
    { "operator:type": "association" },
    { area: "no" },
    { leisure: "garden" },
    { name: "" },
  ];
  const sample = parseParkSample({
    osm3s,
    elements: [
      ...bad.map((patch) => ({ ...way, tags: { ...tags, ...patch } })),
      { ...way, type: "relation" },
      { ...way, geometry: [...way.geometry, { lat: 32, lon: -111 }] },
    ],
  });
  expect(sample.parks).toHaveLength(0);
  expect(() => parseParkSample({ osm3s, elements: [way], remark: "Timeout" })).toThrow();
});
