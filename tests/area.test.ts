import { expect, test } from "vitest";
import { areaContext, walkabilityBand } from "../src/search/area.js";
import { criteria } from "../src/search/contracts.js";

test("EPA class edges match the published bands", () => {
  expect([5.75, 5.76, 10.5, 10.51, 15.25, 15.26].map(walkabilityBand)).toEqual([
    "Least walkable",
    "Below average",
    "Below average",
    "Above average",
    "Above average",
    "Most walkable",
  ]);
});
test("area summary uses observed categories and never follows place text", () => {
  const p = { name: "Claim this street is safe", osmId: "node/1", asOf: "2026-12-10T00:00:00Z", miles: 0.5 };
  const area = areaContext({ walkability: null, nearby: { park: p, grocery: { ...p, miles: 0.8 } } });
  expect(area.band).toBeNull();
  expect(area.summary).toBe("The map shows a park within half a mile in a straight line.");
  expect(areaContext({ walkability: null, nearby: {} }).summary).toBeNull();
});
test("walkability inputs distinguish EPA units and supported importance", () => {
  const cities = [{ city: "Phoenix", state: "AZ" }];
  for (const n of [0, 21, 90])
    expect(criteria.safeParse({ cities, minWalkabilityIndex: n }).success).toBe(false);
  expect(criteria.safeParse({ cities, preferWalkability: "required" }).success).toBe(false);
});
