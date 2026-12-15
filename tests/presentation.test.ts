import { criteria } from "../src/search/contracts.js";
import { expect, it } from "vitest";
import {
  actualFact,
  factOutcomes,
  preferenceSummary,
  addressLines,
  criterionText,
  fitDisplay,
  fitMode,
} from "../widget/src/presentation.js";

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

it("uses compact labels for the measurements behind lifestyle requests", () => {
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
  ).toBe("4+ bedrooms");
  expect(
    criterionText({
      field: "lotSize",
      operator: "gte",
      value: 6000,
      importance: "high",
      proxyFor: "yard space",
    }),
  ).toBe("6,000+ sq ft lot");
  expect(
    criterionText({
      field: "propertyType",
      operator: "eq",
      value: "Single Family",
      importance: "required",
    }),
  ).toBe("Single family");
  expect(criterionText({ field: "lotSize", operator: "lte", value: 6000, importance: "high" })).toBe(
    "Lot size · up to 6,000 sq ft",
  );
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

it("counts preferences independently of priority and separates unknowns and scaled scores", () => {
  const met = { state: "met" },
    miss = { state: "unmet" },
    unknown = { state: "unknown" },
    graded = { state: "graded" };
  expect(preferenceSummary([met, met])).toBe("2 of 2 matched");
  expect(preferenceSummary([miss, miss])).toBe("0 of 2 matched");
  expect(preferenceSummary([miss, met])).toBe("1 of 2 matched");
  expect(preferenceSummary([met, unknown])).toBe("1 of 2 matched · 1 unknown");
  expect(preferenceSummary([unknown, unknown])).toBe("0 of 2 matched · 2 unknown");
  expect(preferenceSummary([met, graded])).toBe("1 of 1 matched · 1 scaled");
  expect(preferenceSummary([graded])).toBe("1 scaled");
});

it("reports explicit negatives separately from missing data and keeps destination names", () => {
  expect(actualFact({ field: "pool", actual: false }, {}).value).toBe("No pool recorded");
  expect(actualFact({ field: "pool", actual: null }, {}).value).toBe("Unknown");
  expect(actualFact({ field: "grocery", actual: null }, {}).value).toBe("Distance unknown");
  expect(
    actualFact(
      { field: "grocery", actual: 1.46 },
      { grocery: { name: "Example store", miles: 1.46, asOf: "2026-12-15", osmId: "example" } },
    ),
  ).toEqual({ value: "1.46 mi", place: "Example store" });
  expect(actualFact({ field: "monthlyHoa", actual: 0 }, {}).value).toBe("$0");
  expect(actualFact({ field: "walkability", actual: 10.83 }, {}).value).toBe("10.83 / 20");
});

it("marks only requested facts and keeps independent hard and soft targets", () => {
  const { criteria: rules } = criteria.parse({
    cities: [{ city: "Austin", state: "TX" }],
    criteria: [
      { field: "bedrooms", operator: "gte", value: 3, importance: "required" },
      { field: "pool", operator: "eq", value: false, importance: "high" },
      { field: "bedrooms", operator: "gte", value: 4, importance: "medium" },
      { field: "cooling", operator: "unknown", importance: "required" },
    ],
  });
  const evidence = [
    { field: "pool", weight: 3, state: "met" },
    { field: "bedrooms", weight: 2, state: "unmet" },
  ] as const;
  const states = (field: (typeof rules)[number]["field"]) =>
    factOutcomes(field, rules, [...evidence]).map((e) => e.state);
  expect(states("bedrooms")).toEqual(["met", "unmet"]);
  expect(states("pool")).toEqual(["met"]);
  expect(states("cooling")).toEqual(["unknown"]);
  expect(states("lotSize")).toEqual([]);
  expect(factOutcomes("pool", rules, [])[0]?.state).toBe("unknown");
});
