import { criteria } from "../src/search/contracts.js";
import { expect, it } from "vitest";
import { addressLines, criterionText, fitDisplay, fitMode } from "../widget/src/presentation.js";

it.each([
  [1, 100, "Excellent fit", "excellent"],
  [0.9, 90, "Excellent fit", "excellent"],
  [0.89999, 89.9, "Good fit", "good"],
  [0.89, 89, "Good fit", "good"],
  [0.75, 75, "Good fit", "good"],
  [0.7499, 74.9, "Partial fit", "partial"],
  [0.74, 74, "Partial fit", "partial"],
  [0.5, 50, "Partial fit", "partial"],
  [0.4999, 49.9, "Low fit", "low"],
  [0.49, 49, "Low fit", "low"],
  [0, 0, "Low fit", "low"],
  [0.99999, 99.9, "Excellent fit", "excellent"],
] as const)("displays %s in its original band", (score, number, label, tone) => {
  expect(fitDisplay(score, 1, "preferences")).toEqual({ number, label, tone });
});

it("distinguishes partial evidence, missing evidence and absent preferences", () => {
  expect(fitDisplay(0.75, 0.75, "preferences").number).toBe(75);
  expect(fitDisplay(null, null, "preferences").number).toBeNull();
  for (const score of [0, 1, null, undefined, NaN, Infinity, -1, 1.01]) {
    expect(fitDisplay(score, 0, "preferences")).toEqual({
      number: null,
      label: "Unverified",
      tone: "neutral",
    });
  }
  for (const score of [null, undefined, NaN, Infinity, -1, 1.01])
    expect(fitDisplay(score, 1, "preferences").number).toBeNull();
});

it("keeps inclusive prices, booleans, proximity and proxies explicit", () => {
  expect(criterionText({ field: "price", operator: "lte", value: 650000, importance: "required" })).toBe(
    "Up to $650k",
  );
  expect(criterionText({ field: "price", operator: "gte", value: 650001, importance: "high" })).toBe(
    "At least $650,001",
  );
  expect(criterionText({ field: "pool", operator: "eq", value: false, importance: "medium" })).toBe(
    "No swimming pool",
  );
  expect(criterionText({ field: "pool", operator: "unknown", importance: "required" })).toBe("Pool unknown");
  expect(criterionText({ field: "park", operator: "lte", value: 0.75, importance: "required" })).toBe(
    "Park within 0.75 mi",
  );
  expect(
    criterionText({
      field: "bedrooms",
      operator: "gte",
      value: 4,
      importance: "medium",
      proxyFor: "office space",
    }),
  ).toContain("proxy for office space");
});

it("splits only an exact city suffix and retains unit numbers", () => {
  const h = {
    address: "Example, Unit B, Scottsdale, AZ 85260",
    city: "Scottsdale",
    state: "AZ",
    zipCode: "85260",
  };
  expect(addressLines(h)).toEqual(["Example, Unit B", "Scottsdale, AZ 85260"]);
  expect(addressLines({ ...h, state: "TX" })).toEqual([h.address]);
});

it("shows 100 only on exact requirements-only matches when no preference score exists", () => {
  const input = criteria.parse({
    cities: [{ city: "Scottsdale", state: "AZ" }],
    criteria: [{ field: "price", operator: "lte", value: 650000, importance: "required" }],
  });
  const result = {
    status: "matches",
    criteria: { ...input, dataset: "real" as const },
    appliedCriteria: input.criteria,
  };
  expect(fitDisplay(null, null, fitMode(result))).toEqual({
    number: 100,
    label: "Full match",
    tone: "excellent",
  });
  const review = fitMode({ ...result, status: "unknown_only" });
  expect(fitDisplay(null, null, review)).toMatchObject({ number: null, label: "Unverified" });
  expect(
    fitMode({
      ...result,
      appliedCriteria: [
        ...input.criteria,
        { field: "pool", operator: "eq", value: true, importance: "high" },
      ],
    }),
  ).toBe("preferences");
  expect(
    fitMode({ ...result, criteria: { ...result.criteria, unsupportedPreferences: ["private pool"] } }),
  ).toBe("preferences");
});
