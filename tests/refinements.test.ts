import { expect, it } from "vitest";
import { criteria } from "../src/search/contracts.js";
import { rulesFor } from "../src/search/normalize.js";
import { availableFields, initial } from "../widget/src/rule-editor.js";
import { refine } from "../widget/src/refinements.js";

const cities = [{ city: "Austin", state: "TX" }];

it("edits a mixed legacy and structured search in place without duplicating filters", () => {
  const current = criteria.parse({
    cities,
    dataset: "sample",
    minBedrooms: 3,
    maxPrice: 900000,
    offset: 6,
    limit: 3,
    radius: { latitude: 30, longitude: -97, miles: 10 },
    zipCode: "78704",
    criteria: [{ field: "pool", operator: "eq", value: true, importance: "high" }],
    nearby: [{ category: "grocery", maxMiles: 1, importance: "medium" }],
    unsupportedPreferences: ["quiet"],
  });
  const draft = rulesFor(current);
  draft[0] = { ...draft[0]!, importance: "required" };
  draft[1] = { ...draft[1]!, value: "750000" };
  draft.push({ ...initial("bathrooms"), value: "2.5" });
  const result = criteria.parse(refine(current, draft, "priceAsc"));
  expect(current.criteria[0]?.importance).toBe("high");
  expect(result).toMatchObject({
    cities,
    radius: current.radius,
    zipCode: "78704",
    dataset: "sample",
    limit: 3,
    offset: 0,
    sort: "priceAsc",
    unsupportedPreferences: ["quiet"],
  });
  expect(rulesFor(result)).toEqual([
    { field: "pool", operator: "eq", value: true, importance: "required" },
    { field: "price", operator: "lte", value: 750000, importance: "required" },
    { field: "bedrooms", operator: "gte", value: 3, importance: "required" },
    { field: "grocery", operator: "lte", value: 1, importance: "medium" },
    { field: "bathrooms", operator: "gte", value: 2.5, importance: "required" },
  ]);
});

it("removes just the selected row and keeps ranges, proxies and reviews", () => {
  const current = criteria.parse({
    cities,
    minPrice: 300000,
    maxPrice: 800000,
    minBedrooms: 2,
    propertyType: "Condo",
    preferences: [{ field: "bedrooms", target: 3, proxyFor: "office space" }],
    criteria: [{ field: "bathrooms", operator: "unknown", importance: "required" }],
  });
  const rules = rulesFor(current);
  expect(availableFields(rules)).not.toContain("bedrooms");
  const draft = rules.filter((r) => r.field !== "propertyType");
  expect(availableFields(draft)).toContain("propertyType");
  const result = criteria.parse(refine(current, draft, current.sort));
  expect(rulesFor(result)).toEqual(draft);
});

it("adds preferences without replacing required filters or allowing duplicate fields", () => {
  const current = criteria.parse({ cities, minBedrooms: 3, preferWalkability: "high" });
  const draft = [
    ...rulesFor(current),
    initial("pool", "medium"),
    { ...initial("park", "low"), value: "0.75" },
  ];
  const result = criteria.parse(refine(current, draft, current.sort));
  expect(rulesFor(result)).toEqual([
    initial("bedrooms"),
    { field: "walkability", operator: "higher", importance: "high" },
    { field: "pool", operator: "eq", value: true, importance: "medium" },
    { field: "park", operator: "lte", value: 0.75, importance: "low" },
  ]);
  for (const rule of draft) expect(availableFields(draft)).not.toContain(rule.field);
  expect(availableFields(draft)).toContain("price");
  expect(availableFields(Array(24).fill(initial("price")))).toEqual([]);
  expect(criteria.parse(refine(current, [], current.sort)).criteria).toEqual([]);
});
