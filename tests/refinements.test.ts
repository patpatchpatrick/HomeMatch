import { expect, it } from "vitest";
import { criteria } from "../src/search/contracts.js";
import { rulesFor } from "../src/search/normalize.js";
import { editableFilters, refine } from "../widget/src/refinements.js";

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
  const form = new FormData();
  form.set("priority-0", "required");
  form.set("price", "750000");
  form.set("bathrooms", "2.5");
  form.set("sort", "priceAsc");
  const result = criteria.parse(refine(current, rulesFor(current), form));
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

it("clears only an explicitly blank input and keeps ranges, proxies and reviews", () => {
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
  expect(editableFilters(rules).map((f) => f.field)).toEqual(["squareFootage", "propertyType"]);
  const form = new FormData();
  form.set("propertyType", "");
  const result = refine(current, rules, form);
  expect(rulesFor(result)).toEqual(rules.filter((r) => r.field !== "propertyType"));
});
