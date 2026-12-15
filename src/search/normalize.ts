import type { Criteria } from "./contracts.js";
import type { Field, Rule } from "./fields.js";

// Older MCP clients can still send the original named filters. Resolve those
// once at the boundary, so they share comparisons, coverage and explanations.
const aliases = {
  minPrice: ["price", "gte"],
  maxPrice: ["price", "lte"],
  propertyType: ["propertyType", "eq"],
  minBedrooms: ["bedrooms", "gte"],
  minBathrooms: ["bathrooms", "gte"],
  minSquareFootage: ["squareFootage", "gte"],
  maxSquareFootage: ["squareFootage", "lte"],
  minLotSize: ["lotSize", "gte"],
  minYearBuilt: ["yearBuilt", "gte"],
  maxYearBuilt: ["yearBuilt", "lte"],
  maxMonthlyHoa: ["monthlyHoa", "lte"],
  hasPool: ["pool", "eq"],
  hasCooling: ["cooling", "eq"],
  minGarageSpaces: ["garageSpaces", "gte"],
  minWalkabilityIndex: ["walkability", "gte"],
} as const satisfies Record<string, [Field, Rule["operator"]]>;
export function rulesFor(input: Criteria): Rule[] {
  const rules = [...input.criteria];
  for (const key of Object.keys(aliases) as (keyof typeof aliases)[]) {
    const value = input[key];
    const [field, operator] = aliases[key];
    if (value !== undefined) rules.push({ field, operator, value, importance: "required" });
  }
  for (const { field, target, importance, proxyFor } of input.preferences)
    rules.push({ field, operator: "gte", value: target, importance, ...(proxyFor ? { proxyFor } : {}) });
  for (const place of input.nearby)
    rules.push({
      field: place.category,
      operator: "lte",
      value: place.maxMiles,
      importance: place.importance,
    });
  if (input.preferWalkability)
    rules.push({ field: "walkability", operator: "higher", importance: input.preferWalkability });

  return rules;
}

export function withRules(input: Criteria, rules: Rule[]): Criteria {
  const next = { ...input, offset: 0, criteria: rules, preferences: [], nearby: [] };
  delete next.preferWalkability;
  for (const key of Object.keys(aliases) as (keyof typeof aliases)[]) delete next[key];
  return next;
}
