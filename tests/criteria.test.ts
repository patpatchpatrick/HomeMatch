import { expressions } from "../src/search/field-expressions.js";
import { expect, test } from "vitest";
import { criteria, ruleSchema } from "../src/search/schema.js";
import { definition, fieldNames, maxRules } from "../src/search/fields.js";
import { rulesFor, withRules } from "../src/search/normalize.js";

const cities = [{ city: "Scottsdale", state: "AZ" }];
const pool = { field: "pool", operator: "eq", value: true, importance: "high" };

test("a bedroom minimum and an office preference can share the same field", () => {
  const input = criteria.parse({
    cities,
    minBedrooms: 3,
    preferences: [{ field: "bedrooms", target: 4, importance: "medium", proxyFor: "office space" }],
  });
  expect(rulesFor(input)).toEqual([
    { field: "bedrooms", operator: "gte", value: 3, importance: "required" },
    { field: "bedrooms", operator: "gte", value: 4, importance: "medium", proxyFor: "office space" },
  ]);
});

test("every registered comparison accepts its declared type and priority", () => {
  for (const field of fieldNames) {
    const spec = definition(field);
    for (const operator of spec.operators) {
      for (const importance of ["required", "high", "medium", "low"]) {
        const parsed = ruleSchema.safeParse({
          field,
          operator,
          importance,
          ...(operator === "higher" ? {} : { value: spec.initial }),
        });
        expect(parsed.success).toBe(operator !== "higher" || importance !== "required");
      }
    }
  }
});

test("field-specific validation rejects invalid comparisons, injected fields and unsupported proxies", () => {
  for (const patch of [
    { operator: "gte" },
    { value: "true" },
    { value: null },
    { value: 1 },
    { importance: "maybe" },
    { field: "price;drop table" },
    { operator: "unknown" },
    { operator: "higher" },
    { field: "park", operator: "lte", value: 3 },
    { field: "price", value: -1 },
    { field: "bedrooms", value: 2.5 },
    { proxyFor: "private access" },
    { field: "propertyType", value: "Castle" },
    { raw: "sql" },
  ])
    expect(ruleSchema.safeParse({ ...pool, ...patch }).success).toBe(false);
  expect(criteria.safeParse({ cities, criteria: Array(maxRules).fill(pool), minBedrooms: 3 }).success).toBe(
    false,
  );
});

test("legacy filters stay intact when switching to rules and resetting pagination", () => {
  const original = criteria.parse({
    cities,
    offset: 6,
    hasPool: false,
    minBedrooms: 3,
    maxMonthlyHoa: 0,
    preferences: [
      { field: "bedrooms", target: 4, proxyFor: "office space" },
      { field: "squareFootage", target: 2000 },
      { field: "bathrooms", target: 2.5 },
    ],
    nearby: [{ category: "park", maxMiles: 0.5 }],
    preferWalkability: "high",
  });
  const rules = rulesFor(original);
  const next = criteria.parse(withRules(original, rules));
  expect(next.offset).toBe(0);
  expect(rulesFor(next)).toEqual(rules);
  expect(rules).toContainEqual({ field: "pool", operator: "eq", value: false, importance: "required" });
  expect(rules).toContainEqual({ field: "monthlyHoa", operator: "lte", value: 0, importance: "required" });
});

test("a named filter, explicit rule and repeated preferences contribute once per target", () => {
  const beds = { field: "bedrooms", operator: "gte", value: 3, importance: "low" };
  const parsed = criteria.parse({
    cities,
    minBedrooms: 3,
    criteria: [beds, { ...beds, importance: "required" }, pool, pool],
    hasPool: true,
    nearby: [
      { category: "park", maxMiles: 0.5, importance: "high" },
      { category: "park", maxMiles: 0.5, importance: "medium" },
    ],
    preferences: [
      { field: "bedrooms", target: 4, proxyFor: "office space" },
      { field: "bedrooms", target: 4, importance: "high" },
    ],
  });
  expect(rulesFor(parsed)).toEqual([
    { ...beds, importance: "required" },
    { ...pool, importance: "required" },
    { ...beds, value: 4, importance: "high", proxyFor: "office space" },
    { field: "park", operator: "lte", value: 0.5, importance: "high" },
  ]);
});

test.each([
  { minPrice: 700000, maxPrice: 650000 },
  { minBedrooms: 3, criteria: [{ field: "bedrooms", operator: "eq", value: 2, importance: "required" }] },
  { hasPool: false, criteria: [{ ...pool, importance: "required" }] },
  { hasPool: true, criteria: [{ field: "pool", operator: "unknown", importance: "required" }] },
])("conflicting requirements request revision", (input) => {
  expect(() => criteria.parse({ cities, ...input })).toThrow(/Conflicting required/);
});

test("inclusive bounds and a different preference can coexist", () => {
  expect(
    criteria.safeParse({
      cities,
      minBedrooms: 3,
      criteria: [
        { field: "bedrooms", operator: "lte", value: 3, importance: "required" },
        { field: "bedrooms", operator: "eq", value: 3, importance: "required" },
        { field: "bedrooms", operator: "gte", value: 4, importance: "high" },
      ],
    }).success,
  ).toBe(true);
});

test("every public field has one fixed server-owned SQL mapping", () => {
  expect(Object.keys(expressions).sort()).toEqual([...fieldNames].sort());
  expect(rulesFor(criteria.parse({ cities }))).toEqual([]);
});
